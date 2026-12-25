
-- ==========================================
-- TINYQUEST DATABASE SETUP
-- PostgreSQL
-- ==========================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CHALLENGES TABLE
CREATE TABLE IF NOT EXISTS challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(100) NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    user_id UUID NOT NULL,

    CONSTRAINT check_challenge_progress
        CHECK (progress >= 0 AND progress <= 100),

    CONSTRAINT fk_challenges_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- 3. INDEXES
CREATE INDEX IF NOT EXISTS ix_users_email
    ON users(email);

CREATE INDEX IF NOT EXISTS ix_challenges_user_id
    ON challenges(user_id);
