CREATE TABLE IF NOT EXISTS bills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  billing_period CHAR(7) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assignment_id) REFERENCES room_assignments(id),
  UNIQUE KEY uq_bill (assignment_id,billing_period,title),
  CHECK (amount > 0)
);
CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bill_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method ENUM('Cash','GCash','Bank Transfer') NOT NULL,
  reference VARCHAR(150) NOT NULL DEFAULT '',
  status ENUM('Pending','Paid','Rejected') NOT NULL DEFAULT 'Pending',
  review_note VARCHAR(500) NOT NULL DEFAULT '',
  submission_key CHAR(36) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  FOREIGN KEY (bill_id) REFERENCES bills(id),
  CHECK (amount > 0)
);
