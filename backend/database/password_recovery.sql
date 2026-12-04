CREATE TABLE IF NOT EXISTS password_recovery (
  user_id INT UNSIGNED NOT NULL,
  code_hash CHAR(64) NULL,
  email_token_hash CHAR(64) NULL,
  email_token_expires_at DATETIME NULL,
  last_email_sent_at DATETIME NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_password_recovery_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;
