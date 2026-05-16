# Library Management System — Complete Setup Guide

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Java JDK | 17+ | https://adoptium.net |
| Maven | 3.8+ | https://maven.apache.org |
| Node.js | 18+ | https://nodejs.org |
| MySQL | 8.0+ | https://dev.mysql.com/downloads |
| Git | any | https://git-scm.com |

---

## Step 1 — MySQL Database Setup

```sql
-- 1. Open MySQL CLI or MySQL Workbench
mysql -u root -p

-- 2. Run the schema file
source /path/to/library-management/docs/schema.sql;

-- 3. Verify tables created
USE library_db;
SHOW TABLES;
-- Expected: books, issued_books, users
```

---

## Step 2 — Google OAuth2 Setup (Google Cloud Console)

1. Go to https://console.cloud.google.com
2. Create a **New Project** → name it `LibraryMS`
3. Navigate to **APIs & Services → Credentials**
4. Click **Create Credentials → OAuth 2.0 Client IDs**
5. Application type: **Web application**
6. Add **Authorized redirect URIs**:
   ```
   http://localhost:8080/api/oauth2/callback/google
   ```
7. Copy your **Client ID** and **Client Secret**

---

## Step 3 — Backend Configuration

Open `backend/src/main/resources/application.properties` and update:

```properties
# Database
spring.datasource.url=jdbc:mysql://localhost:3306/library_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD

# Google OAuth2 — paste your credentials from Step 2
spring.security.oauth2.client.registration.google.client-id=YOUR_GOOGLE_CLIENT_ID
spring.security.oauth2.client.registration.google.client-secret=YOUR_GOOGLE_CLIENT_SECRET

# JWT Secret — generate a strong 64-char hex string
app.jwt.secret=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
```

### Generate a Secure JWT Secret

```bash
# Linux/Mac
openssl rand -hex 32

# Or use this online tool: https://www.allkeysgenerator.com/Random/Security-Encryption-Key-Generator.aspx
```

---

## Step 4 — Run the Backend

```bash
cd library-management/backend

# Build and run
mvn spring-boot:run

# Or build JAR first
mvn clean package -DskipTests
java -jar target/library-management-1.0.0.jar
```

**Verify backend is running:**
```
GET http://localhost:8080/api/books
```
Expected: `{"success":true,"message":"Success","data":{...}}`

---

## Step 5 — Frontend Setup

```bash
cd library-management/frontend

# Install dependencies
npm install

# Create environment file
echo "REACT_APP_API_URL=http://localhost:8080/api" > .env.local

# Start development server
npm start
```

**App opens at:** http://localhost:3000

---

## Step 6 — Making the First Admin User

After your first Google login, promote yourself to ADMIN via MySQL:

```sql
USE library_db;
UPDATE users SET role = 'ADMIN' WHERE email = 'your-google-email@gmail.com';
```

Then refresh the page — you'll see the **Admin** menu in the navbar.

---

## Step 7 — Verify Everything Works

### Test Checklist

| Test | Expected |
|------|----------|
| Open http://localhost:3000 | Redirected to `/login` |
| Click "Sign in with Google" | Google OAuth flow starts |
| After login | Redirected to `/dashboard` |
| Browse `/books` | Book catalog loads with search/filter |
| Issue a book | Modal opens, book marked unavailable |
| Return from `/my-issues` | Book marked as returned |
| Admin → Dashboard | Stats and recent activity visible |
| Admin → Manage Books | CRUD operations work |

---

## Production Deployment

### Backend (Spring Boot JAR)

```bash
# Build production JAR
mvn clean package -DskipTests

# Run with production profile
java -jar target/library-management-1.0.0.jar \
  --spring.profiles.active=prod \
  --server.port=8080
```

**application-prod.properties:**
```properties
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=false
logging.level.com.library=INFO
```

### Frontend (React Build)

```bash
# Build static files
npm run build

# Serve with Nginx or any static host
# Build output is in /frontend/build/
```

**Nginx config snippet:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /path/to/frontend/build;
    index index.html;

    location / {
        try_files $uri /index.html;   # SPA fallback
    }

    location /api/ {
        proxy_pass http://localhost:8080/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Update Google OAuth Redirect URI for Production

Add to Google Cloud Console Authorized Redirect URIs:
```
https://yourdomain.com/api/oauth2/callback/google
```

Update `application.properties`:
```properties
app.frontend.url=https://yourdomain.com
app.oauth2.authorized-redirect-uris=https://yourdomain.com/oauth2/redirect
```

---

## Common Issues & Fixes

### CORS errors
- Ensure `app.frontend.url` in `application.properties` exactly matches your React dev URL (default: `http://localhost:3000`)
- No trailing slash

### OAuth2 redirect_uri_mismatch
- In Google Console, the redirect URI must be exactly:  
  `http://localhost:8080/api/oauth2/callback/google`
- Match the `server.servlet.context-path=/api` prefix

### MySQL connection refused
```bash
# Check MySQL is running
sudo systemctl status mysql
sudo systemctl start mysql
```

### Port 8080 already in use
```bash
# Find the process
lsof -i :8080
kill -9 <PID>
# Or change port in application.properties: server.port=8081
```

### Token not set after Google login
- Check browser console for redirect URL
- Verify `REACT_APP_API_URL` in `.env.local` is correct
- Confirm `app.oauth2.authorized-redirect-uris` matches your frontend URL + `/oauth2/redirect`

---

## Frontend JSX Structure

All React component and utility files use the `.jsx` extension:

```
src/
├── App.jsx                     ← Root component
├── index.jsx                   ← Entry point
├── components/**/*.jsx         ← Reusable components
├── pages/**/*.jsx              ← Page components
├── context/**/*.jsx            ← React contexts
├── hooks/**/*.jsx              ← Custom hooks
├── services/**/*.jsx           ← API service layer
└── utils/helpers.jsx           ← Utility functions
```

**Note:** CSS files remain as `.css`. The `.jsx` extension tells editors like VS Code to apply JSX syntax highlighting and React-specific linting rules automatically. React Scripts (CRA) handles `.jsx` files natively — no configuration changes needed.

### VS Code Setup (Recommended)
Install these extensions for the best development experience:
- **ES7+ React/Redux snippets** — JSX shortcuts
- **Prettier** — Code formatting
- **ESLint** — Linting with React rules
- **Auto Rename Tag** — Sync JSX opening/closing tags
