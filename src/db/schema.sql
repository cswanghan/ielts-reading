CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    username   TEXT    NOT NULL UNIQUE,
    password   TEXT    NOT NULL,
    phone      TEXT,
    role       TEXT    NOT NULL DEFAULT 'user',
    status     TEXT    NOT NULL DEFAULT 'pending',
    invited_by INTEGER,
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (invited_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS invite_codes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    code       TEXT    NOT NULL UNIQUE,
    creator_id INTEGER NOT NULL,
    max_uses   INTEGER NOT NULL DEFAULT 1,
    used_count INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (creator_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_invite_codes_code ON invite_codes(code);

-- IELTS test sessions
CREATE TABLE IF NOT EXISTS test_sessions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL,
    test_id     TEXT    NOT NULL,
    raw_score   INTEGER NOT NULL DEFAULT 0,
    band_score  REAL    NOT NULL DEFAULT 0,
    duration    INTEGER NOT NULL DEFAULT 0,
    time_limit  INTEGER NOT NULL DEFAULT 3600,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Per-question answers
CREATE TABLE IF NOT EXISTS test_answers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  INTEGER NOT NULL,
    question_no INTEGER NOT NULL,
    passage_no  INTEGER NOT NULL,
    q_type      TEXT    NOT NULL,
    user_answer TEXT    NOT NULL DEFAULT '',
    correct_ans TEXT    NOT NULL,
    is_correct  INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (session_id) REFERENCES test_sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_test_sessions_user ON test_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_test_sessions_test ON test_sessions(test_id);
CREATE INDEX IF NOT EXISTS idx_test_answers_session ON test_answers(session_id);
