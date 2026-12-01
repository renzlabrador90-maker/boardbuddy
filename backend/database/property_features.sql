CREATE TABLE IF NOT EXISTS properties (
  landlord_id INT UNSIGNED PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  address VARCHAR(500) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  house_rules TEXT,
  photo MEDIUMTEXT,
  FOREIGN KEY (landlord_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INT UNSIGNED PRIMARY KEY,
  photo MEDIUMTEXT,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS room_photos (
  room_id INT UNSIGNED PRIMARY KEY,
  photo MEDIUMTEXT,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS tenant_invitations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  tenant_id INT UNSIGNED NULL,
  email VARCHAR(255) NULL,
  move_in_date DATE NOT NULL,
  agreed_rent DECIMAL(10,2) NOT NULL,
  status ENUM('pending','accepted','declined','cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  CONSTRAINT fk_invitations_tenant FOREIGN KEY (tenant_id) REFERENCES users(id),
  CONSTRAINT chk_invitation_recipient CHECK (tenant_id IS NOT NULL OR email IS NOT NULL),
  INDEX (email, status),
  INDEX idx_invitations_tenant (tenant_id, status)
);
CREATE TABLE IF NOT EXISTS assignment_details (
  assignment_id INT UNSIGNED PRIMARY KEY,
  agreed_rent DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (assignment_id) REFERENCES room_assignments(id)
);
CREATE TABLE IF NOT EXISTS property_join_codes (
  landlord_id INT UNSIGNED PRIMARY KEY,
  code CHAR(16) NOT NULL UNIQUE,
  FOREIGN KEY (landlord_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS property_join_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  landlord_id INT UNSIGNED NOT NULL,
  tenant_id INT UNSIGNED NOT NULL,
  status ENUM('pending','approved','declined') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_join_request (landlord_id,tenant_id),
  FOREIGN KEY (landlord_id) REFERENCES users(id),
  FOREIGN KEY (tenant_id) REFERENCES users(id)
);
