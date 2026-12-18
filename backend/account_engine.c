#define _POSIX_C_SOURCE 200809L
#include <ctype.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

#define MAGIC_HEADER 0x4842494EU /* "HBIN" - Harbor India */
#define FORMAT_VERSION 2
#define MAX_ACCOUNTS 128
#define MAX_NAME_LEN 80
#define MAX_EMAIL_LEN 96
#define MAX_PHONE_LEN 24
#define MAX_ACCT_NO_LEN 24
#define MAX_NOTE_LEN 100
#define MAX_TRANSACTIONS 200
#define MAX_AMOUNT_PAISE 1000000000000LL /* ₹10,00,00,00,000.00 max */

typedef enum {
    TX_OPEN = 1,
    TX_DEPOSIT = 2,
    TX_WITHDRAW = 3,
    TX_RENAME = 4
} TxType;

typedef struct {
    uint32_t id;
    uint32_t type;
    int64_t amount_paise;
    int64_t balance_after_paise;
    int64_t timestamp;
    char note[MAX_NOTE_LEN];
} TransactionRecord;

typedef struct {
    uint8_t active;
    char account_number[MAX_ACCT_NO_LEN];
    char holder_name[MAX_NAME_LEN];
    char email[MAX_EMAIL_LEN];
    char phone[MAX_PHONE_LEN];
    int64_t balance_paise;
    int64_t total_deposited_paise;
    int64_t total_withdrawn_paise;
    int64_t created_at;
    int64_t updated_at;
    uint32_t total_tx_count;
    uint32_t stored_tx_count;
    TransactionRecord transactions[MAX_TRANSACTIONS];
} AccountRecord;

typedef struct {
    uint32_t magic;
    uint32_t version;
    uint32_t account_count;
    AccountRecord accounts[MAX_ACCOUNTS];
} BankDatabase;

static void print_json_escaped(const char *str) {
    putchar('"');
    for (const unsigned char *p = (const unsigned char *)str; *p != '\0'; p++) {
        switch (*p) {
            case '"':  printf("\\\""); break;
            case '\\': printf("\\\\"); break;
            case '\b': printf("\\b"); break;
            case '\f': printf("\\f"); break;
            case '\n': printf("\\n"); break;
            case '\r': printf("\\r"); break;
            case '\t': printf("\\t"); break;
            default:
                if (*p < 0x20) {
                    printf("\\u%04x", *p);
                } else {
                    putchar(*p);
                }
                break;
        }
    }
    putchar('"');
}

static void format_paise(int64_t paise, char *buf, size_t buf_size) {
    int negative = paise < 0;
    uint64_t abs_paise = negative ? (uint64_t)(-paise) : (uint64_t)paise;
    uint64_t rupees = abs_paise / 100ULL;
    uint64_t rem = abs_paise % 100ULL;
    if (negative) {
        snprintf(buf, buf_size, "-%llu.%02llu", (unsigned long long)rupees, (unsigned long long)rem);
    } else {
        snprintf(buf, buf_size, "%llu.%02llu", (unsigned long long)rupees, (unsigned long long)rem);
    }
}

static const char *tx_type_name(uint32_t type) {
    switch (type) {
        case TX_OPEN:     return "OPEN";
        case TX_DEPOSIT:  return "DEPOSIT";
        case TX_WITHDRAW: return "WITHDRAW";
        case TX_RENAME:   return "RENAME";
        default:          return "UNKNOWN";
    }
}

static void trim_and_sanitize(const char *src, char *dst, size_t dst_size) {
    if (dst_size == 0) return;
    if (src == NULL) {
        dst[0] = '\0';
        return;
    }
    while (*src != '\0' && isspace((unsigned char)*src)) {
        src++;
    }
    size_t len = strlen(src);
    while (len > 0 && isspace((unsigned char)src[len - 1])) {
        len--;
    }
    size_t out = 0;
    for (size_t i = 0; i < len && out < dst_size - 1; i++) {
        unsigned char c = (unsigned char)src[i];
        if (c >= 0x20 && c != 0x7F) {
            dst[out++] = (char)c;
        }
    }
    dst[out] = '\0';
}

static int strcasecmp_ascii(const char *a, const char *b) {
    while (*a != '\0' && *b != '\0') {
        int ca = tolower((unsigned char)*a);
        int cb = tolower((unsigned char)*b);
        if (ca != cb) return ca - cb;
        a++;
        b++;
    }
    return tolower((unsigned char)*a) - tolower((unsigned char)*b);
}

static int normalize_account_number(const char *raw, char *out, size_t out_size) {
    char trimmed[64];
    trim_and_sanitize(raw, trimmed, sizeof(trimmed));
    size_t j = 0;
    for (size_t i = 0; trimmed[i] != '\0' && j < out_size - 1; i++) {
        unsigned char c = (unsigned char)trimmed[i];
        if (isalnum(c) || c == '-') {
            out[j++] = (char)toupper(c);
        } else if (!isspace(c)) {
            return 0;
        }
    }
    out[j] = '\0';
    return (j >= 4 && j <= 20);
}

static int validate_email(const char *raw, char *out, size_t out_size) {
    trim_and_sanitize(raw, out, out_size);
    size_t len = strlen(out);
    if (len < 5 || len >= out_size) return 0;

    const char *at = NULL;
    const char *dot_after_at = NULL;
    for (size_t i = 0; i < len; i++) {
        unsigned char c = (unsigned char)out[i];
        if (isspace(c)) return 0;
        if (c == '@') {
            if (at != NULL || i == 0) return 0;
            at = &out[i];
        } else if (c == '.' && at != NULL && &out[i] > at + 1) {
            dot_after_at = &out[i];
        }
    }
    if (at == NULL || dot_after_at == NULL || dot_after_at[1] == '\0') {
        return 0;
    }
    for (size_t i = 0; i < len; i++) {
        out[i] = (char)tolower((unsigned char)out[i]);
    }
    return 1;
}

static int validate_phone(const char *raw, char *out, size_t out_size) {
    char tmp[64];
    trim_and_sanitize(raw, tmp, sizeof(tmp));
    if (tmp[0] == '\0') {
        out[0] = '\0';
        return 1; /* Phone is optional */
    }
    size_t digits = 0;
    size_t j = 0;
    for (size_t i = 0; tmp[i] != '\0' && j < out_size - 1; i++) {
        unsigned char c = (unsigned char)tmp[i];
        if (isdigit(c)) {
            digits++;
            out[j++] = (char)c;
        } else if (c == '+' || c == '-' || c == ' ' || c == '(' || c == ')') {
            out[j++] = (char)c;
        } else {
            return 0;
        }
    }
    out[j] = '\0';
    return (digits >= 7 && digits <= 15);
}

/* Parses INR currency strings like "500", "1,250.50", "₹250" into integer paise.
   Rejects negative signs, zero (unless allow_zero), NaN, >2 decimal places, and non-numeric input. */
static int parse_inr_to_paise(const char *raw, int64_t *out_paise, int allow_zero) {
    if (raw == NULL) return 0;

    char buf[128];
    trim_and_sanitize(raw, buf, sizeof(buf));
    if (buf[0] == '\0') return 0;

    const char *p = buf;
    /* Strip UTF-8 Rupee sign (0xE2 0x82 0xB9), '$', or "Rs"/"INR" prefix */
    if ((unsigned char)p[0] == 0xE2 && (unsigned char)p[1] == 0x82 && (unsigned char)p[2] == 0xB9) {
        p += 3;
    } else if (*p == '$') {
        p += 1;
    } else if ((p[0] == 'R' || p[0] == 'r') && (p[1] == 's' || p[1] == 'S')) {
        p += 2;
        if (*p == '.') p++;
    } else if ((p[0] == 'I' || p[0] == 'i') && (p[1] == 'N' || p[1] == 'n') && (p[2] == 'R' || p[2] == 'r')) {
        p += 3;
    }

    while (*p != '\0' && isspace((unsigned char)*p)) p++;
    if (*p == '+' || *p == '-') {
        return 0; /* Reject explicit signs */
    }
    if (*p == '\0') return 0;

    int64_t rupees = 0;
    int64_t paise = 0;
    int seen_digit = 0;
    int seen_dot = 0;
    int frac_digits = 0;

    for (; *p != '\0'; p++) {
        if (*p == ',') continue;
        if (*p == '.') {
            if (seen_dot) return 0;
            seen_dot = 1;
            continue;
        }
        if (!isdigit((unsigned char)*p)) return 0;
        seen_digit = 1;
        int digit = *p - '0';
        if (!seen_dot) {
            if (rupees > (MAX_AMOUNT_PAISE / 100LL - digit) / 10LL) {
                return 0;
            }
            rupees = rupees * 10LL + digit;
        } else {
            if (frac_digits >= 2) return 0;
            paise = paise * 10LL + digit;
            frac_digits++;
        }
    }

    if (!seen_digit) return 0;
    if (frac_digits == 1) paise *= 10LL;

    int64_t total = rupees * 100LL + paise;
    if (!allow_zero && total <= 0) return 0;
    if (allow_zero && total < 0) return 0;
    if (total > MAX_AMOUNT_PAISE) return 0;

    *out_paise = total;
    return 1;
}

static void print_error_json(const char *code, const char *message, const AccountRecord *acct,
                             int64_t requested_paise, int64_t shortfall_paise) {
    char bal_str[32], req_str[32], short_str[32];
    printf("{\"ok\":false,\"code\":");
    print_json_escaped(code);
    printf(",\"error\":");
    print_json_escaped(message);
    if (acct != NULL) {
        format_paise(acct->balance_paise, bal_str, sizeof(bal_str));
        printf(",\"balancePaise\":%lld,\"balanceFormatted\":", (long long)acct->balance_paise);
        print_json_escaped(bal_str);
    }
    if (requested_paise > 0) {
        format_paise(requested_paise, req_str, sizeof(req_str));
        printf(",\"requestedPaise\":%lld,\"requestedFormatted\":", (long long)requested_paise);
        print_json_escaped(req_str);
    }
    if (shortfall_paise > 0) {
        format_paise(shortfall_paise, short_str, sizeof(short_str));
        printf(",\"shortfallPaise\":%lld,\"shortfallFormatted\":", (long long)shortfall_paise);
        print_json_escaped(short_str);
    }
    printf("}\n");
}

static void print_account_json(const AccountRecord *acct, const char *message, int64_t last_amount_paise, int is_new) {
    char bal_str[32], dep_str[32], wit_str[32], last_str[32];
    format_paise(acct->balance_paise, bal_str, sizeof(bal_str));
    format_paise(acct->total_deposited_paise, dep_str, sizeof(dep_str));
    format_paise(acct->total_withdrawn_paise, wit_str, sizeof(wit_str));
    format_paise(last_amount_paise, last_str, sizeof(last_str));

    printf("{\"ok\":true,\"isNewAccount\":%s", is_new ? "true" : "false");
    if (message != NULL && message[0] != '\0') {
        printf(",\"message\":");
        print_json_escaped(message);
    }
    if (last_amount_paise > 0) {
        printf(",\"amountPaise\":%lld,\"amountFormatted\":", (long long)last_amount_paise);
        print_json_escaped(last_str);
    }
    printf(",\"account\":{");
    printf("\"accountNumber\":");
    print_json_escaped(acct->account_number);
    printf(",\"holderName\":");
    print_json_escaped(acct->holder_name);
    printf(",\"email\":");
    print_json_escaped(acct->email);
    printf(",\"phone\":");
    print_json_escaped(acct->phone);
    printf(",\"balancePaise\":%lld", (long long)acct->balance_paise);
    printf(",\"balanceFormatted\":");
    print_json_escaped(bal_str);
    printf(",\"totalDepositedPaise\":%lld", (long long)acct->total_deposited_paise);
    printf(",\"totalDepositedFormatted\":");
    print_json_escaped(dep_str);
    printf(",\"totalWithdrawnPaise\":%lld", (long long)acct->total_withdrawn_paise);
    printf(",\"totalWithdrawnFormatted\":");
    print_json_escaped(wit_str);
    printf(",\"createdAt\":%lld", (long long)acct->created_at);
    printf(",\"updatedAt\":%lld", (long long)acct->updated_at);
    printf(",\"totalTransactions\":%u", acct->total_tx_count);
    printf(",\"transactions\":[");
    for (uint32_t i = 0; i < acct->stored_tx_count; i++) {
        const TransactionRecord *tx = &acct->transactions[i];
        char amt_buf[32], after_buf[32];
        format_paise(tx->amount_paise, amt_buf, sizeof(amt_buf));
        format_paise(tx->balance_after_paise, after_buf, sizeof(after_buf));
        if (i > 0) putchar(',');
        printf("{");
        printf("\"id\":%u", tx->id);
        printf(",\"type\":");
        print_json_escaped(tx_type_name(tx->type));
        printf(",\"amountPaise\":%lld", (long long)tx->amount_paise);
        printf(",\"amountFormatted\":");
        print_json_escaped(amt_buf);
        printf(",\"balanceAfterPaise\":%lld", (long long)tx->balance_after_paise);
        printf(",\"balanceAfterFormatted\":");
        print_json_escaped(after_buf);
        printf(",\"timestamp\":%lld", (long long)tx->timestamp);
        printf(",\"note\":");
        print_json_escaped(tx->note);
        printf("}");
    }
    printf("]}}\n");
}

static void append_transaction(AccountRecord *acct, TxType type, int64_t amount_paise, const char *note) {
    acct->total_tx_count += 1;
    uint32_t idx;
    if (acct->stored_tx_count < MAX_TRANSACTIONS) {
        idx = acct->stored_tx_count++;
    } else {
        memmove(&acct->transactions[0], &acct->transactions[1],
                sizeof(TransactionRecord) * (MAX_TRANSACTIONS - 1));
        idx = MAX_TRANSACTIONS - 1;
    }

    TransactionRecord *tx = &acct->transactions[idx];
    memset(tx, 0, sizeof(*tx));
    tx->id = acct->total_tx_count;
    tx->type = (uint32_t)type;
    tx->amount_paise = amount_paise;
    tx->balance_after_paise = acct->balance_paise;
    tx->timestamp = (int64_t)time(NULL);
    if (note != NULL && note[0] != '\0') {
        trim_and_sanitize(note, tx->note, sizeof(tx->note));
    } else {
        snprintf(tx->note, sizeof(tx->note), "%s",
                 type == TX_DEPOSIT ? "Cash deposit" :
                 type == TX_WITHDRAW ? "Cash withdrawal" :
                 type == TX_OPEN ? "Opening balance" : "Account holder updated");
    }
}

static int ensure_parent_dir(const char *filepath) {
    char dir_path[PATH_MAX];
    snprintf(dir_path, sizeof(dir_path), "%s", filepath);
    char *slash = strrchr(dir_path, '/');
    if (slash == NULL) return 0;
    *slash = '\0';
    if (dir_path[0] == '\0') return 0;

    struct stat st;
    if (stat(dir_path, &st) == 0) {
        return S_ISDIR(st.st_mode) ? 0 : -1;
    }
    if (mkdir(dir_path, 0755) != 0 && errno != EEXIST) {
        return -1;
    }
    return 0;
}

static int save_db(int fd, const BankDatabase *db) {
    if (lseek(fd, 0, SEEK_SET) < 0) return -1;
    if (ftruncate(fd, 0) != 0) return -1;
    const char *ptr = (const char *)db;
    size_t remaining = sizeof(BankDatabase);
    while (remaining > 0) {
        ssize_t written = write(fd, ptr, remaining);
        if (written <= 0) {
            if (errno == EINTR) continue;
            return -1;
        }
        ptr += written;
        remaining -= (size_t)written;
    }
    fsync(fd);
    return 0;
}

static int load_or_create_db(int fd, BankDatabase *db) {
    struct stat st;
    if (fstat(fd, &st) != 0) return -1;

    if (st.st_size == (off_t)sizeof(BankDatabase)) {
        if (lseek(fd, 0, SEEK_SET) < 0) return -1;
        ssize_t n = read(fd, db, sizeof(BankDatabase));
        if (n == (ssize_t)sizeof(BankDatabase) &&
            db->magic == MAGIC_HEADER &&
            db->version == FORMAT_VERSION &&
            db->account_count <= MAX_ACCOUNTS) {
            return 0;
        }
    }

    memset(db, 0, sizeof(BankDatabase));
    db->magic = MAGIC_HEADER;
    db->version = FORMAT_VERSION;
    db->account_count = 0;
    return save_db(fd, db);
}

static AccountRecord *find_account(BankDatabase *db, const char *acct_no) {
    for (uint32_t i = 0; i < db->account_count && i < MAX_ACCOUNTS; i++) {
        if (db->accounts[i].active &&
            strcasecmp_ascii(db->accounts[i].account_number, acct_no) == 0) {
            return &db->accounts[i];
        }
    }
    return NULL;
}

int main(int argc, char *argv[]) {
    const char *db_path = getenv("ACCOUNT_DB_PATH");
    if (db_path == NULL || db_path[0] == '\0') {
        db_path = "data/accounts_v2.dat";
    }

    if (ensure_parent_dir(db_path) != 0) {
        print_error_json("STORAGE_ERROR", "Unable to prepare account storage directory.", NULL, 0, 0);
        return 1;
    }

    int fd = open(db_path, O_RDWR | O_CREAT, 0600);
    if (fd < 0) {
        print_error_json("STORAGE_ERROR", "Unable to open the account database file.", NULL, 0, 0);
        return 1;
    }

    if (flock(fd, LOCK_EX) != 0) {
        close(fd);
        print_error_json("LOCK_ERROR", "Unable to lock the account database for safe access.", NULL, 0, 0);
        return 1;
    }

    BankDatabase *db = (BankDatabase *)calloc(1, sizeof(BankDatabase));
    if (db == NULL) {
        flock(fd, LOCK_UN);
        close(fd);
        print_error_json("MEMORY_ERROR", "Unable to allocate memory for account record.", NULL, 0, 0);
        return 1;
    }

    if (load_or_create_db(fd, db) != 0) {
        free(db);
        flock(fd, LOCK_UN);
        close(fd);
        print_error_json("READ_ERROR", "Unable to read or initialize account database.", NULL, 0, 0);
        return 1;
    }

    if (argc < 2) {
        free(db);
        flock(fd, LOCK_UN);
        close(fd);
        print_error_json("UNKNOWN_COMMAND", "No command specified.", NULL, 0, 0);
        return 1;
    }

    const char *cmd = argv[1];
    int exit_code = 0;

    if (strcmp(cmd, "login") == 0) {
        /* login <account_number> <holder_name> <email> [phone] [opening_balance] */
        if (argc < 5) {
            print_error_json("INVALID_INPUT", "Account number, full name, and email address are required.", NULL, 0, 0);
            exit_code = 1;
        } else {
            char acct_no[MAX_ACCT_NO_LEN];
            char clean_name[MAX_NAME_LEN];
            char clean_email[MAX_EMAIL_LEN];
            char clean_phone[MAX_PHONE_LEN];

            if (!normalize_account_number(argv[2], acct_no, sizeof(acct_no))) {
                print_error_json("INVALID_ACCOUNT_NO",
                                 "Account number must be 4 to 20 letters or digits (for example, SB104288).",
                                 NULL, 0, 0);
                exit_code = 1;
            } else {
                trim_and_sanitize(argv[3], clean_name, sizeof(clean_name));
                if (strlen(clean_name) < 2) {
                    print_error_json("INVALID_NAME", "Please enter your full name (at least 2 characters).", NULL, 0, 0);
                    exit_code = 1;
                } else if (!validate_email(argv[4], clean_email, sizeof(clean_email))) {
                    print_error_json("INVALID_EMAIL", "Please enter a valid email address.", NULL, 0, 0);
                    exit_code = 1;
                } else if (!validate_phone(argc >= 6 ? argv[5] : "", clean_phone, sizeof(clean_phone))) {
                    print_error_json("INVALID_PHONE", "Please enter a valid phone number (7 to 15 digits) or leave it blank.", NULL, 0, 0);
                    exit_code = 1;
                } else {
                    AccountRecord *existing = find_account(db, acct_no);
                    if (existing != NULL) {
                        if (strcasecmp_ascii(existing->email, clean_email) != 0 ||
                            strcasecmp_ascii(existing->holder_name, clean_name) != 0) {
                            print_error_json(
                                "ACCOUNT_MISMATCH",
                                "This account number is registered to a different name or email address.",
                                NULL, 0, 0);
                            exit_code = 1;
                        } else {
                            if (clean_phone[0] != '\0' && strcmp(existing->phone, clean_phone) != 0) {
                                snprintf(existing->phone, sizeof(existing->phone), "%s", clean_phone);
                                save_db(fd, db);
                            }
                            print_account_json(existing, "Welcome back. Account record loaded.", 0, 0);
                        }
                    } else {
                        if (db->account_count >= MAX_ACCOUNTS) {
                            print_error_json("DB_FULL", "Maximum account capacity reached.", NULL, 0, 0);
                            exit_code = 1;
                        } else {
                            int64_t opening_paise = 0;
                            const char *open_raw = (argc >= 7 && argv[6][0] != '\0') ? argv[6] : "0";
                            if (!parse_inr_to_paise(open_raw, &opening_paise, 1)) {
                                print_error_json(
                                    "INVALID_AMOUNT",
                                    "Opening balance must be ₹0.00 or greater with up to 2 decimal places.",
                                    NULL, 0, 0);
                                exit_code = 1;
                            } else {
                                AccountRecord *created = &db->accounts[db->account_count++];
                                memset(created, 0, sizeof(*created));
                                created->active = 1;
                                snprintf(created->account_number, sizeof(created->account_number), "%s", acct_no);
                                snprintf(created->holder_name, sizeof(created->holder_name), "%s", clean_name);
                                snprintf(created->email, sizeof(created->email), "%s", clean_email);
                                snprintf(created->phone, sizeof(created->phone), "%s", clean_phone);
                                created->balance_paise = opening_paise;
                                created->total_deposited_paise = opening_paise;
                                created->total_withdrawn_paise = 0;
                                int64_t now = (int64_t)time(NULL);
                                created->created_at = now;
                                created->updated_at = now;
                                append_transaction(created, TX_OPEN, opening_paise, "Account opened");

                                if (save_db(fd, db) != 0) {
                                    print_error_json("WRITE_ERROR", "Unable to save new account record.", NULL, 0, 0);
                                    exit_code = 1;
                                } else {
                                    print_account_json(created, "Account created and saved.", opening_paise, 1);
                                }
                            }
                        }
                    }
                }
            }
        }
    } else {
        /* All other commands require an account number as argv[2] */
        if (argc < 3) {
            print_error_json("INVALID_ACCOUNT_NO", "Account number is required.", NULL, 0, 0);
            exit_code = 1;
        } else {
            char acct_no[MAX_ACCT_NO_LEN];
            if (!normalize_account_number(argv[2], acct_no, sizeof(acct_no))) {
                print_error_json("INVALID_ACCOUNT_NO", "Invalid account number.", NULL, 0, 0);
                exit_code = 1;
            } else {
                AccountRecord *acct = find_account(db, acct_no);
                if (acct == NULL) {
                    print_error_json("ACCOUNT_NOT_FOUND", "Account record not found. Please log in again.", NULL, 0, 0);
                    exit_code = 1;
                } else if (strcmp(cmd, "summary") == 0 || strcmp(cmd, "balance") == 0) {
                    print_account_json(acct, "Balance verified from account record.", 0, 0);
                } else if (strcmp(cmd, "deposit") == 0) {
                    if (argc < 4) {
                        print_error_json("INVALID_AMOUNT", "Please enter a valid deposit amount greater than ₹0.00.", acct, 0, 0);
                        exit_code = 1;
                    } else {
                        int64_t amount_paise = 0;
                        if (!parse_inr_to_paise(argv[3], &amount_paise, 0)) {
                            print_error_json(
                                "INVALID_AMOUNT",
                                "Deposit rejected. Please enter a positive rupee amount (for example, 500 or 250.50).",
                                acct, 0, 0);
                            exit_code = 1;
                        } else if (acct->balance_paise > MAX_AMOUNT_PAISE - amount_paise) {
                            print_error_json("LIMIT_EXCEEDED", "Deposit rejected because it exceeds the maximum account limit.", acct, amount_paise, 0);
                            exit_code = 1;
                        } else {
                            const char *note = (argc >= 5) ? argv[4] : NULL;
                            acct->balance_paise += amount_paise;
                            acct->total_deposited_paise += amount_paise;
                            acct->updated_at = (int64_t)time(NULL);
                            append_transaction(acct, TX_DEPOSIT, amount_paise, note);

                            if (save_db(fd, db) != 0) {
                                print_error_json("WRITE_ERROR", "Unable to save deposit to the account record.", acct, 0, 0);
                                exit_code = 1;
                            } else {
                                char msg[128], amt_str[32];
                                format_paise(amount_paise, amt_str, sizeof(amt_str));
                                snprintf(msg, sizeof(msg), "Successfully deposited ₹%s.", amt_str);
                                print_account_json(acct, msg, amount_paise, 0);
                            }
                        }
                    }
                } else if (strcmp(cmd, "withdraw") == 0) {
                    if (argc < 4) {
                        print_error_json("INVALID_AMOUNT", "Please enter a valid withdrawal amount greater than ₹0.00.", acct, 0, 0);
                        exit_code = 1;
                    } else {
                        int64_t amount_paise = 0;
                        if (!parse_inr_to_paise(argv[3], &amount_paise, 0)) {
                            print_error_json(
                                "INVALID_AMOUNT",
                                "Withdrawal rejected. Please enter a positive rupee amount (for example, 200 or 150.50).",
                                acct, 0, 0);
                            exit_code = 1;
                        } else if (amount_paise > acct->balance_paise) {
                            int64_t shortfall = amount_paise - acct->balance_paise;
                            char amt_str[32], bal_str[32], diff_str[32], msg[256];
                            format_paise(amount_paise, amt_str, sizeof(amt_str));
                            format_paise(acct->balance_paise, bal_str, sizeof(bal_str));
                            format_paise(shortfall, diff_str, sizeof(diff_str));
                            snprintf(msg, sizeof(msg),
                                     "Withdrawal declined: ₹%s exceeds your available balance of ₹%s by ₹%s.",
                                     amt_str, bal_str, diff_str);
                            print_error_json("INSUFFICIENT_FUNDS", msg, acct, amount_paise, shortfall);
                            exit_code = 1;
                        } else {
                            const char *note = (argc >= 5) ? argv[4] : NULL;
                            acct->balance_paise -= amount_paise;
                            acct->total_withdrawn_paise += amount_paise;
                            acct->updated_at = (int64_t)time(NULL);
                            append_transaction(acct, TX_WITHDRAW, amount_paise, note);

                            if (save_db(fd, db) != 0) {
                                print_error_json("WRITE_ERROR", "Unable to save withdrawal to the account record.", acct, 0, 0);
                                exit_code = 1;
                            } else {
                                char msg[128], amt_str[32];
                                format_paise(amount_paise, amt_str, sizeof(amt_str));
                                snprintf(msg, sizeof(msg), "Successfully withdrew ₹%s.", amt_str);
                                print_account_json(acct, msg, amount_paise, 0);
                            }
                        }
                    }
                } else if (strcmp(cmd, "rename") == 0) {
                    if (argc < 4) {
                        print_error_json("INVALID_NAME", "Please enter an account holder name.", acct, 0, 0);
                        exit_code = 1;
                    } else {
                        char clean_name[MAX_NAME_LEN];
                        trim_and_sanitize(argv[3], clean_name, sizeof(clean_name));
                        if (strlen(clean_name) < 2) {
                            print_error_json("INVALID_NAME", "Account holder name must be at least 2 characters long.", acct, 0, 0);
                            exit_code = 1;
                        } else {
                            snprintf(acct->holder_name, sizeof(acct->holder_name), "%s", clean_name);
                            acct->updated_at = (int64_t)time(NULL);
                            append_transaction(acct, TX_RENAME, 0, clean_name);
                            if (save_db(fd, db) != 0) {
                                print_error_json("WRITE_ERROR", "Unable to save account holder name.", acct, 0, 0);
                                exit_code = 1;
                            } else {
                                print_account_json(acct, "Account holder name updated.", 0, 0);
                            }
                        }
                    }
                } else {
                    print_error_json("UNKNOWN_COMMAND", "Unsupported account operation.", acct, 0, 0);
                    exit_code = 1;
                }
            }
        }
    }

    free(db);
    flock(fd, LOCK_UN);
    close(fd);
    return exit_code;
}
