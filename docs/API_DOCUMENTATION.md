# Library Management System — REST API Documentation

**Base URL:** `http://localhost:8080/api`  
**Authentication:** Bearer JWT token in `Authorization` header  
**Response Format:** All responses use `ApiResponse<T>` wrapper

```json
{
  "success": true,
  "message": "Success",
  "data": { ... }
}
```

---

## Authentication

### GET /auth/me
Returns the currently authenticated user.

**Auth required:** Yes  
**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@gmail.com",
    "imageUrl": "https://...",
    "role": "USER",
    "active": true,
    "createdAt": "2024-01-15T10:30:00",
    "activeIssuesCount": 2
  }
}
```

### OAuth2 Flow
```
1. Frontend redirects to:
   GET /oauth2/authorize/google?redirect_uri=http://localhost:3000/oauth2/redirect

2. User authenticates with Google

3. Backend redirects to:
   http://localhost:3000/oauth2/redirect?token=<JWT_TOKEN>

4. Frontend stores token, calls GET /auth/me to fetch user
```

---

## Books

### GET /books
Get paginated list of all active books.

**Auth required:** No  
**Query Params:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| page | int | 0 | Page number (0-indexed) |
| size | int | 10 | Items per page |
| sortBy | string | createdAt | Field to sort by |
| sortDir | string | desc | `asc` or `desc` |

**Response:**
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "id": 1,
        "title": "Clean Code",
        "author": "Robert C. Martin",
        "isbn": "978-0132350884",
        "category": "Programming",
        "description": "...",
        "publisher": "Prentice Hall",
        "publishedDate": "2008-08-01",
        "coverImageUrl": null,
        "totalCopies": 3,
        "availableCopies": 2,
        "price": 35.99,
        "available": true,
        "createdAt": "2024-01-10T09:00:00"
      }
    ],
    "page": 0,
    "size": 10,
    "totalElements": 42,
    "totalPages": 5,
    "last": false
  }
}
```

### GET /books/search
Search and filter books.

**Query Params:**

| Param | Type | Description |
|-------|------|-------------|
| search | string | Full-text search (title, author, ISBN, category) |
| category | string | Filter by exact category |
| page | int | Page number |
| size | int | Page size |

### GET /books/available
Get only books with availableCopies > 0.

### GET /books/categories
Get list of all distinct categories.

**Response:** `["Business", "Fiction", "History", "Programming", ...]`

### GET /books/{id}
Get single book by ID.

### POST /books
Create a new book.

**Auth required:** Yes (ADMIN only)  
**Request Body:**
```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "isbn": "978-0132350884",
  "category": "Programming",
  "description": "A handbook of agile software craftsmanship",
  "publisher": "Prentice Hall",
  "publishedDate": "2008-08-01",
  "coverImageUrl": "https://example.com/cover.jpg",
  "totalCopies": 3,
  "price": 35.99
}
```

**Validation Rules:**
- `title` — required, max 255 chars
- `author` — required, max 255 chars
- `isbn` — required, 10-20 chars, must be unique
- `category` — required
- `totalCopies` — required, min 1
- `price` — optional, must be >= 0

### PUT /books/{id}
Update an existing book.

**Auth required:** Yes (ADMIN only)  
**Body:** Same as POST /books

### DELETE /books/{id}
Soft-delete a book (sets active = false).

**Auth required:** Yes (ADMIN only)

---

## Issue & Return

### POST /issues
Issue a book to the currently authenticated user.

**Auth required:** Yes  
**Request Body:**
```json
{
  "bookId": 3,
  "dueDate": "2024-02-15",
  "remarks": "Handle with care"
}
```

**Validation:**
- `bookId` — required
- `dueDate` — required, must be in the future
- Returns 409 CONFLICT if book unavailable or already issued to user

**Response:**
```json
{
  "success": true,
  "message": "Book issued successfully",
  "data": {
    "id": 42,
    "userId": 2,
    "userName": "John Doe",
    "bookId": 3,
    "bookTitle": "Design Patterns",
    "bookAuthor": "Gang of Four",
    "bookIsbn": "978-0201633610",
    "issueDate": "2024-01-20",
    "dueDate": "2024-02-15",
    "returnDate": null,
    "status": "ISSUED",
    "totalFine": null,
    "overdue": false,
    "daysOverdue": 0
  }
}
```

### PUT /issues/{id}/return
Return an issued book.

**Auth required:** Yes  
**Request Body (optional):**
```json
{
  "remarks": "Returned in good condition"
}
```

### GET /issues/my
Get current user's issued books with optional status filter.

**Query Params:**

| Param | Type | Description |
|-------|------|-------------|
| status | string | `ISSUED`, `RETURNED`, `OVERDUE`, `LOST` |
| page | int | Page number |
| size | int | Page size |

### GET /issues
Get all issued books across all users.

**Auth required:** Yes (ADMIN only)  
**Query Params:** Same as GET /issues/my

### GET /issues/{id}
Get a single issue record by ID.

---

## Admin

### GET /admin/dashboard
Get aggregated statistics for admin overview.

**Auth required:** Yes (ADMIN only)  
**Response:**
```json
{
  "success": true,
  "data": {
    "totalBooks": 42,
    "availableBooks": 35,
    "totalUsers": 150,
    "issuedBooks": 18,
    "overdueBooks": 3,
    "recentActivity": [ ... ],
    "overdueList": [ ... ]
  }
}
```

### GET /admin/users
Get paginated list of all users.

**Query Params:**

| Param | Type | Description |
|-------|------|-------------|
| search | string | Search by name or email |
| page | int | Page number |
| size | int | Page size |

### PUT /admin/users/{id}/role
Change a user's role.

**Query Param:** `role=ADMIN` or `role=USER`

### DELETE /admin/users/{id}
Deactivate a user account (soft delete).

---

## Error Responses

All errors follow the same structure:

```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

### Validation Errors (400)
```json
{
  "success": false,
  "message": "Validation failed",
  "data": {
    "isbn": "ISBN must be between 10-20 characters",
    "title": "Title is required"
  }
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request / Validation error |
| 401 | Unauthorized (invalid/expired token) |
| 403 | Forbidden (insufficient role) |
| 404 | Resource not found |
| 409 | Conflict (e.g. book unavailable, duplicate ISBN) |
| 500 | Internal server error |

---

## Pagination Response Structure

All paginated endpoints return:

```json
{
  "content": [...],
  "page": 0,
  "size": 10,
  "totalElements": 42,
  "totalPages": 5,
  "last": false
}
```

---

## Book Issue Status Flow

```
ISSUED ──── return ────▶ RETURNED
  │
  │ (auto via scheduled task at midnight)
  ▼
OVERDUE ─── return ───▶ RETURNED
  │
  ▼
LOST  (manual admin update)
```

---

## Guest Login

### POST /auth/guest
Creates a temporary guest account for read-only browsing. No registration required.

**Auth required:** No  
**Response:**
```json
{
  "success": true,
  "message": "Welcome! You are browsing as a guest.",
  "data": {
    "accessToken": "eyJ...",
    "tokenType": "Bearer",
    "user": {
      "id": 42,
      "name": "Guest User",
      "role": "GUEST",
      "provider": "GUEST"
    }
  }
}
```

**Guest restrictions:**
- Can read: `GET /books`, `GET /books/{id}`, `GET /books/search`, `GET /books/categories`
- Cannot: `POST /issues`, `PUT /issues/**`, `GET /issues/my`, `GET /payments/**`
- Guest accounts are automatically deleted after 24 hours

---

## Payments

### POST /payments/create-order
Create a Razorpay order to pay an overdue fine.

**Auth required:** Yes (USER or ADMIN)  
**Request Body:**
```json
{ "issuedBookId": 42 }
```

**Response:**
```json
{
  "data": {
    "razorpayOrderId": "order_xxx",
    "amount": 5.00,
    "currency": "INR",
    "keyId": "rzp_test_...",
    "bookTitle": "Clean Code",
    "userName": "John Doe",
    "userEmail": "john@example.com",
    "paymentId": 1
  }
}
```

### POST /payments/verify
Verify Razorpay payment signature after checkout.

**Request Body:**
```json
{
  "razorpayOrderId": "order_xxx",
  "razorpayPaymentId": "pay_xxx",
  "razorpaySignature": "abc123..."
}
```

### GET /payments/my
User's payment history (paginated).

### GET /payments (Admin)
All payments with optional `?status=SUCCESS|PENDING|FAILED|REFUNDED` filter.

### GET /payments/stats (Admin)
```json
{
  "totalRevenue": 1250.00,
  "successfulPayments": 48,
  "pendingPayments": 3,
  "totalPayments": 55
}
```

### POST /payments/cash (Admin)
Record offline cash payment: `{ "issuedBookId": 42, "notes": "Collected at desk" }`

### PUT /payments/waive/{issuedBookId} (Admin)
Waive fine: `?notes=First-time+waiver`

---

## Book Return / Lost Actions

### PUT /issues/{id}/return
Return a book OR report it as lost.

**Request Body:**
```json
{
  "action": "RETURN",
  "remarks": "Good condition"
}
```
```json
{
  "action": "LOST",
  "remarks": "Lost during travel"
}
```

- `"RETURN"` — marks as RETURNED, increments `availableCopies`
- `"LOST"` — marks as LOST, does **NOT** increment copies, fine remains
