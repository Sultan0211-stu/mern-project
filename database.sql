CREATE DATABASE IF NOT EXISTS mern_auth_db;
USE mern_auth_db;

-- --------------------------------------------------------
-- Table: users
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                 INT           AUTO_INCREMENT PRIMARY KEY,
  name               VARCHAR(100)  NOT NULL,
  email              VARCHAR(100)  NOT NULL UNIQUE,
  phone              VARCHAR(20)   DEFAULT NULL,
  password           VARCHAR(255)  NOT NULL,
  reset_token        VARCHAR(255)  DEFAULT NULL,
  reset_token_expiry DATETIME      DEFAULT NULL,
  created_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_email       (email),
  INDEX idx_reset_token (reset_token)
);

-- --------------------------------------------------------
-- Table: items
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS items (
  id          INT          AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NOT NULL,
  title       VARCHAR(255) NOT NULL,
  description TEXT         DEFAULT NULL,
  status      ENUM('active', 'pending', 'completed') DEFAULT 'active',
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_user_id (user_id),
  INDEX idx_status  (status)
);
