# Which suite catches each change

Pact caught 8/10, API e2e caught 8/10. Both 6, pact only 2, e2e only 2, neither 0. Control false alarms: 0.

| # | Change | Pact | API e2e | Verdict |
|---|---|---|---|---|
| 01 | rename-price-field | fails | fails | both |
| 02 | price-number-to-string | fails | fails | both |
| 03 | remove-author-from-book | fails | fails | both |
| 04 | order-requires-shipping-method | fails | fails | both |
| 05 | create-order-201-to-200 | fails | fails | both |
| 06 | missing-book-404-to-400 | fails | fails | both |
| 07 | order-quantity-renamed-qty | passes | fails | e2e only |
| 08 | created-at-iso-to-epoch | fails | passes | pact only |
| 09 | error-body-error-to-message | fails | passes | pact only |
| 10 | order-status-pending-to-created | passes | fails | e2e only |
| C | control-add-optional-isbn | passes | passes | control |

## Failing tests

### 01 rename-price-field

Pact:
- a request for book 1 [has a matching body: $ -> Actual map is missing the following keys: price]
- a request for books by Martin Fowler [has a matching body: $[*] -> Actual map is missing the following keys: price]
API e2e:
- books returns a book

### 02 price-number-to-string

Pact:
- a request for book 1 [has a matching body: $.price -> Expected '3999' (String) to be an integer]
API e2e:
- books returns a book

### 03 remove-author-from-book

Pact:
- a request for book 1 [has a matching body: $ -> Actual map is missing the following keys: author]
API e2e:
- books returns a book

### 04 order-requires-shipping-method

Pact:
- a request to order 2 copies of book 1 [has a matching body: $ -> Actual map is missing the following keys: bookId, id, quantity, status; has status code 201: expected 201 but was 400]
API e2e:
- orders creates an order
- orders reads an order back

### 05 create-order-201-to-200

Pact:
- a request to order 2 copies of book 1 [has status code 201: expected 201 but was 200]
API e2e:
- orders creates an order

### 06 missing-book-404-to-400

Pact:
- a request for book 999 [has status code 404: expected 404 but was 400]
API e2e:
- books returns 404 for a missing book

### 07 order-quantity-renamed-qty

Pact: passes
API e2e:
- orders reads an order back

### 08 created-at-iso-to-epoch

Pact:
- a request for book 1 [has a matching body: $.createdAt -> Expected '1705311000000' to match '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$']
API e2e: passes

### 09 error-body-error-to-message

Pact:
- a request for book 999 [has a matching body: $ -> Actual map is missing the following keys: error]
API e2e: passes

### 10 order-status-pending-to-created

Pact: passes
API e2e:
- orders creates an order
- orders reads an order back

### 11 control-add-optional-isbn

Pact: passes
API e2e: passes

