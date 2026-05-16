-- =============================================================
-- Library Management System - MySQL Schema
-- =============================================================

CREATE DATABASE IF NOT EXISTS library_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE library_db;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    image_url VARCHAR(500),
    email_verified BOOLEAN DEFAULT FALSE,
    password VARCHAR(255),
    provider VARCHAR(20) NOT NULL,
    provider_id VARCHAR(255),
    role VARCHAR(20) NOT NULL DEFAULT 'USER',
    active BOOLEAN DEFAULT TRUE,
    created_at DATETIME NOT NULL,
    updated_at DATETIME,
    INDEX idx_user_email (email),
    INDEX idx_user_provider_id (provider_id)
);

CREATE TABLE IF NOT EXISTS books (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    isbn VARCHAR(20) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    publisher VARCHAR(255),
    published_date DATE,
    cover_image_url VARCHAR(500),
    total_copies INT NOT NULL DEFAULT 1,
    available_copies INT NOT NULL DEFAULT 1,
    price DECIMAL(10,2),
    active BOOLEAN DEFAULT TRUE,
    created_at DATETIME NOT NULL,
    updated_at DATETIME,
    INDEX idx_book_isbn (isbn),
    INDEX idx_book_title (title),
    INDEX idx_book_author (author),
    INDEX idx_book_category (category)
);

CREATE TABLE IF NOT EXISTS issued_books (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    book_id BIGINT NOT NULL,
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    return_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED',
    fine_per_day DOUBLE DEFAULT 1.0,
    total_fine DOUBLE,
    remarks TEXT,
    created_at DATETIME NOT NULL,
    updated_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
    INDEX idx_issued_user (user_id),
    INDEX idx_issued_book (book_id),
    INDEX idx_issued_status (status),
    INDEX idx_issued_due_date (due_date)
);

INSERT INTO users (name, email, email_verified, provider, role, active, created_at) VALUES
('Admin User', 'admin@library.com', TRUE, 'LOCAL', 'ADMIN', TRUE, NOW()),
('John Doe', 'john@example.com', TRUE, 'LOCAL', 'USER', TRUE, NOW()),
('Jane Smith', 'jane@example.com', TRUE, 'LOCAL', 'USER', TRUE, NOW());

INSERT INTO books (title, author, isbn, category, description, publisher, published_date, total_copies, available_copies, price, active, created_at) VALUES
('Clean Code', 'Robert C. Martin', '978-0132350884', 'Programming', 'A handbook of agile software craftsmanship', 'Prentice Hall', '2008-08-01', 3, 3, 35.99, TRUE, NOW()),
('The Pragmatic Programmer', 'David Thomas', '978-0135957059', 'Programming', 'Your journey to mastery', 'Addison-Wesley', '2019-09-23', 2, 2, 49.95, TRUE, NOW()),
('Design Patterns', 'Gang of Four', '978-0201633610', 'Programming', 'Elements of Reusable Object-Oriented Software', 'Addison-Wesley', '1994-11-10', 2, 1, 54.99, TRUE, NOW()),
('Sapiens', 'Yuval Noah Harari', '978-0062316097', 'History', 'A Brief History of Humankind', 'Harper', '2015-02-10', 4, 4, 18.99, TRUE, NOW()),
('Atomic Habits', 'James Clear', '978-0735211292', 'Self-Help', 'Build Good Habits and Break Bad Ones', 'Avery', '2018-10-16', 3, 2, 16.99, TRUE, NOW()),
('The Great Gatsby', 'F. Scott Fitzgerald', '978-0743273565', 'Fiction', 'A story of the fabulously wealthy Jay Gatsby', 'Scribner', '2004-09-30', 5, 5, 14.99, TRUE, NOW()),
('Introduction to Algorithms', 'CLRS', '978-0262033848', 'Computer Science', 'A comprehensive introduction to modern algorithms', 'MIT Press', '2009-07-31', 2, 2, 89.99, TRUE, NOW()),
('1984', 'George Orwell', '978-0451524935', 'Fiction', 'A dystopian social science fiction novel', 'Signet Classics', '1961-01-01', 4, 3, 9.99, TRUE, NOW()),
('The Lean Startup', 'Eric Ries', '978-0307887894', 'Business', 'How Entrepreneurs Use Continuous Innovation', 'Currency', '2011-09-13', 2, 2, 27.00, TRUE, NOW()),
('To Kill a Mockingbird', 'Harper Lee', '978-0061935466', 'Fiction', 'A novel of childhood in a sleepy Alabama town', 'Harper Perennial', '2002-07-23', 3, 3, 15.99, TRUE, NOW());

-- ── Payments table ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    issued_book_id BIGINT NOT NULL,
    amount DOUBLE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    method VARCHAR(20) NOT NULL DEFAULT 'RAZORPAY',
    razorpay_order_id VARCHAR(100) UNIQUE,
    razorpay_payment_id VARCHAR(100),
    razorpay_signature VARCHAR(300),
    notes TEXT,
    created_at DATETIME NOT NULL,
    paid_at DATETIME,
    FOREIGN KEY (user_id)         REFERENCES users(id)        ON DELETE RESTRICT,
    FOREIGN KEY (issued_book_id)  REFERENCES issued_books(id)  ON DELETE RESTRICT,
    INDEX idx_payment_user        (user_id),
    INDEX idx_payment_issued_book (issued_book_id),
    INDEX idx_payment_status      (status)
);

-- ── Add fine_paid column to issued_books ──────────────────────
ALTER TABLE issued_books ADD COLUMN IF NOT EXISTS fine_paid BOOLEAN DEFAULT FALSE;

-- ── Guest accounts are auto-cleaned after 24 hours ────────────
-- The GUEST provider and GUEST role are used for temporary browsing sessions.
-- GuestCleanupScheduler removes them nightly at 2 AM.
-- No manual cleanup needed.

-- ── Reservations table ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reservations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    book_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    queue_position INT,
    notified_at DATETIME,
    expires_at DATETIME,
    created_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    INDEX idx_res_user   (user_id),
    INDEX idx_res_book   (book_id),
    INDEX idx_res_status (status)
);

-- ── Fine management schema updates ────────────────────────────
-- Run these ALTER statements on existing databases

-- Add fine breakdown columns to issued_books
ALTER TABLE issued_books
  ADD COLUMN IF NOT EXISTS book_price_at_issue  DECIMAL(10,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS overdue_fine         DECIMAL(10,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS lost_fine            DECIMAL(10,2) DEFAULT 0.00;

-- PAID is a new valid status value — supported by VARCHAR column (no migration needed)
-- Status values: ISSUED | RETURNED | OVERDUE | LOST | PAID

-- ── Fine management reference ──────────────────────────────────
/*
  Fine Calculation Rules:
  ┌─────────────────────────────────────────────────────────────────────┐
  │ Scenario                    │ Formula                               │
  ├─────────────────────────────┼───────────────────────────────────────┤
  │ Returned on time            │ total_fine = 0                        │
  │ Returned late               │ total_fine = days_late × fine_per_day │
  │ Lost (on time)              │ total_fine = book_price               │
  │ Lost (also overdue)         │ total_fine = book_price + days_late × fine_per_day │
  └─────────────────────────────┴───────────────────────────────────────┘

  Status Lifecycle:
  ISSUED → OVERDUE (midnight scheduler, if past due_date)
  ISSUED / OVERDUE → RETURNED (user returns; on-time: fine=0, late: fine=overdue)
  ISSUED / OVERDUE → LOST     (user reports lost; fine=bookPrice+overdue)
  OVERDUE / LOST / RETURNED (with fine) → PAID (after payment/waiver/cash)
*/
