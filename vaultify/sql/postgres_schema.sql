-- ============================================================
-- Vaultify — PostgreSQL schema (secondary datasource)
-- Stores ONLY file metadata. File bytes live on disk under
-- app.storage.root-path/user_{userId}/{storedFilename}.
-- ============================================================

CREATE DATABASE vaultify_postgres;
-- \c vaultify_postgres

CREATE TABLE IF NOT EXISTS file_records (
    id                BIGSERIAL PRIMARY KEY,
    user_id           BIGINT       NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename   VARCHAR(255) NOT NULL,
    file_path         VARCHAR(500) NOT NULL,
    file_size         BIGINT       NOT NULL,
    mime_type         VARCHAR(150) NOT NULL,
    category          VARCHAR(80)  NOT NULL,
    starred           BOOLEAN      NOT NULL DEFAULT FALSE,
    upload_date       TIMESTAMP    NOT NULL,
    last_modified     TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_file_records_user ON file_records(user_id);
CREATE INDEX IF NOT EXISTS idx_file_records_category ON file_records(user_id, category);
