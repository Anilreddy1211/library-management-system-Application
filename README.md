# 📚 Library Management System

A production-ready, full-stack Library Management System built with **Spring Boot** (backend) and **React** (frontend), featuring Google OAuth2 login, JWT security, role-based access control, and a clean editorial UI design.

---

## ✨ Features

### 👤 User Features
- Google OAuth2 single sign-on
- Browse & search the full book catalog (by title, author, ISBN, category)
- Filter books by category and availability
- Issue books with custom due dates
- View personal borrowing history with status tracking
- Return books directly from the dashboard
- Overdue alerts with fine calculation (₹1/day)

### 🔐 Admin Features
- Admin dashboard with live statistics
- Full CRUD for books (add, edit, soft-delete)
- User management (promote/demote roles, deactivate accounts)
- All transactions view with status filtering
- Overdue book tracking and fine monitoring
- Scheduled auto-marking of overdue books (midnight cron)

---

## 🏗️ Architecture

```
library-management/
├── backend/                    ← Spring Boot application
│   └── src/main/java/com/library/
│       ├── config/             ← SecurityConfig, CORS
│       ├── controller/         ← REST endpoints
│       ├── dto/                ← Request/Response DTOs
│       │   ├── request/
│       │   └── response/
│       ├── entity/             ← JPA entities + enums
│       ├── exception/          ← Global exception handling
│       ├── repository/         ← Spring Data JPA repos
│       ├── security/           ← JWT + OAuth2 components
│       │   └── oauth2/
│       └── service/            ← Business logic
│           └── impl/
│
├── frontend/                   ← React application
│   └── src/
│       ├── components/
│       │   ├── books/          ← BookCard, BookForm, IssueModal
│       │   ├── common/         ← Navbar, Modal, Pagination, Spinner
│       │   └── dashboard/      ← StatCard
│       ├── context/            ← AuthContext (global state)
│       ├── hooks/              ← useBooks, useIssues
│       ├── pages/              ← All page components
│       ├── services/           ← Axios API wrappers
│       └── styles/             ← Global CSS design system
│
└── docs/
    ├── schema.sql              ← MySQL schema + sample data
    ├── API_DOCUMENTATION.md    ← Full REST API reference
    └── SETUP_GUIDE.md          ← Step-by-step setup
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Language | Java 17 |
| Framework | Spring Boot 3.2 |
| Security | Spring Security + Google OAuth2 + JWT (jjwt 0.11) |
| Database | MySQL 8 + Spring Data JPA (Hibernate) |
| Validation | Hibernate Validator (Jakarta Bean Validation) |
| Logging | SLF4J + Logback |
| Build | Maven |
| Frontend | React 18 (Hooks, JSX) |
| Routing | React Router v6 |
| File Format | All components use `.jsx` extension |
| HTTP Client | Axios |
| Styling | Pure CSS (CSS Variables design system) |

---

## 🗄️ Database Schema

```
users
 ├─ id, name, email (unique), imageUrl
 ├─ provider (GOOGLE/LOCAL), providerId
 ├─ role (ADMIN/USER), active
 └─ createdAt, updatedAt

books
 ├─ id, title, author, isbn (unique)
 ├─ category, description, publisher, publishedDate
 ├─ totalCopies, availableCopies, price
 └─ active, createdAt, updatedAt

issued_books
 ├─ id, user_id (FK), book_id (FK)
 ├─ issueDate, dueDate, returnDate
 ├─ status (ISSUED/RETURNED/OVERDUE/LOST)
 ├─ finePerDay, totalFine, remarks
 └─ createdAt, updatedAt
```

---

## 🔌 API Quick Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /books | Public | List all books (paginated) |
| GET | /books/search | Public | Search by title/author/ISBN |
| GET | /books/{id} | Public | Get book detail |
| POST | /books | ADMIN | Create book |
| PUT | /books/{id} | ADMIN | Update book |
| DELETE | /books/{id} | ADMIN | Delete book |
| GET | /auth/me | User | Get current user |
| POST | /issues | User | Issue a book |
| PUT | /issues/{id}/return | User | Return a book |
| GET | /issues/my | User | My issued books |
| GET | /issues | ADMIN | All transactions |
| GET | /admin/dashboard | ADMIN | Stats overview |
| GET | /admin/users | ADMIN | All users |
| PUT | /admin/users/{id}/role | ADMIN | Change user role |

---

## ⚡ Quick Start

```bash
# 1. Setup MySQL
mysql -u root -p < docs/schema.sql

# 2. Configure backend (update application.properties with your credentials)
cd backend && mvn spring-boot:run

# 3. Start frontend
cd frontend
echo "REACT_APP_API_URL=http://localhost:8080/api" > .env.local
npm install && npm start
```

See **docs/SETUP_GUIDE.md** for the full step-by-step instructions including Google OAuth2 setup.

---

## 🔐 Security Design

```
Browser → React (JWT in localStorage)
           ↓  Authorization: Bearer <token>
        Spring Boot
           ↓
        JwtAuthenticationFilter  ← validates every request
           ↓
        SecurityContextHolder    ← sets authenticated principal
           ↓
        @PreAuthorize            ← method-level role checks
           ↓
        Service Layer            ← business logic
```

**OAuth2 Flow:**
```
User clicks "Sign in with Google"
  → /oauth2/authorize/google
  → Google authentication
  → /oauth2/callback/google
  → CustomOAuth2UserService (create/update user)
  → OAuth2SuccessHandler generates JWT
  → Redirect to frontend: /oauth2/redirect?token=<JWT>
  → React stores token, calls /auth/me
```

---

## 📱 UI Design System

The frontend uses a custom CSS design system with:
- **Font:** Playfair Display (headings) + DM Sans (body)
- **Palette:** Deep teal primary (#1B5E6E), warm amber accent (#C4783A), warm off-white background
- **Components:** Cards, badges, modals, tables, pagination — all CSS-only, no UI libraries
- **Layout:** CSS Grid + Flexbox, fully responsive with mobile-first breakpoints

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'Add my feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

**Built with ❤️ using Spring Boot + React**
