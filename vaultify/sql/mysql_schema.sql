-- ============================================================
-- Vaultify — MySQL schema (primary datasource)
-- Run this once, or let Hibernate ddl-auto=update create it for you
-- in development. Keep this file as the source of truth for prod.
-- ============================================================

CREATE DATABASE IF NOT EXISTS vaultify_mysql CHARACTER SET utf8mb4;
USE vaultify_mysql;

CREATE TABLE IF NOT EXISTS users (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name       VARCHAR(120)  NOT NULL,
    email           VARCHAR(180)  NOT NULL UNIQUE,
    password        VARCHAR(255)  NOT NULL,
    role            VARCHAR(20)   NOT NULL DEFAULT 'ROLE_USER',
    email_verified  BOOLEAN       NOT NULL DEFAULT FALSE,
    enabled         BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      DATETIME      NOT NULL,
    updated_at      DATETIME
);

CREATE TABLE IF NOT EXISTS otp_codes (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    email       VARCHAR(180) NOT NULL,
    code        VARCHAR(6)   NOT NULL,
    expires_at  DATETIME     NOT NULL,
    used        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME     NOT NULL,
    INDEX idx_otp_email (email)
);

CREATE TABLE IF NOT EXISTS categories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    name        VARCHAR(80)  NOT NULL,
    icon        VARCHAR(10)  NOT NULL,
    color       VARCHAR(20)  NOT NULL,
    description VARCHAR(255),
    pinned      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME     NOT NULL,
    updated_at  DATETIME,
    CONSTRAINT fk_category_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_category_user (user_id)
);

CREATE TABLE IF NOT EXISTS messages (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id          BIGINT       NOT NULL,
    type             VARCHAR(20)  NOT NULL,
    content          TEXT,
    attached_file_id BIGINT,
    pinned           BOOLEAN      NOT NULL DEFAULT FALSE,
    edited           BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at       DATETIME     NOT NULL,
    updated_at       DATETIME,
    CONSTRAINT fk_message_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_message_user (user_id)
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    action      VARCHAR(40)  NOT NULL,
    detail      VARCHAR(500),
    ip_address  VARCHAR(64),
    created_at  DATETIME     NOT NULL,
    CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_activity_user (user_id),
    INDEX idx_activity_created (created_at)
);
