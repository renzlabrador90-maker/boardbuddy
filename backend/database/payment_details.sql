CREATE TABLE IF NOT EXISTS landlord_payment_details (
  landlord_id INT UNSIGNED PRIMARY KEY,
  gcash_name VARCHAR(100) NOT NULL DEFAULT '',
  gcash_number VARCHAR(20) NOT NULL DEFAULT '',
  bank_name VARCHAR(100) NOT NULL DEFAULT '',
  bank_account_name VARCHAR(100) NOT NULL DEFAULT '',
  bank_account_number VARCHAR(50) NOT NULL DEFAULT '',
  FOREIGN KEY (landlord_id) REFERENCES users(id)
);
