CREATE DATABASE IF NOT EXISTS boardbuddy
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE boardbuddy;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  username VARCHAR(30) NULL,
  email VARCHAR(255) NULL,
  password_hash VARCHAR(255) NULL,
  auth_version INT UNSIGNED NOT NULL DEFAULT 0,
  google_id VARCHAR(255) NULL,
  role ENUM('landlord', 'tenant') NOT NULL,
  phone VARCHAR(30) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_google_id (google_id),
  CONSTRAINT chk_users_login_method CHECK (
    password_hash IS NOT NULL OR google_id IS NOT NULL
  )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_recovery (
  user_id INT UNSIGNED NOT NULL,
  code_hash CHAR(64) NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_password_recovery_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  landlord_id INT UNSIGNED NOT NULL,
  room_number VARCHAR(30) NOT NULL,
  capacity TINYINT UNSIGNED NOT NULL,
  monthly_rent DECIMAL(10, 2) NOT NULL,
  description TEXT NULL,
  amenities TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_landlord_room (landlord_id, room_number),
  CONSTRAINT fk_rooms_landlord FOREIGN KEY (landlord_id)
    REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT chk_rooms_capacity CHECK (capacity >= 1),
  CONSTRAINT chk_rooms_rent CHECK (monthly_rent >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_assignments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id INT UNSIGNED NOT NULL,
  room_id INT UNSIGNED NOT NULL,
  move_in_date DATE NOT NULL,
  move_out_date DATE NULL,
  active_tenant_id INT UNSIGNED GENERATED ALWAYS AS (
    CASE WHEN move_out_date IS NULL THEN tenant_id ELSE NULL END
  ) STORED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_one_active_room_per_tenant (active_tenant_id),
  KEY idx_room_assignments_room (room_id, move_out_date),
  CONSTRAINT fk_assignments_tenant FOREIGN KEY (tenant_id)
    REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_assignments_room FOREIGN KEY (room_id)
    REFERENCES rooms (id) ON DELETE RESTRICT,
  CONSTRAINT chk_assignment_dates CHECK (
    move_out_date IS NULL OR move_out_date >= move_in_date
  )
) ENGINE=InnoDB;

-- Current property, profile, invitation, billing, and payment features.
-- For existing databases, use npm run db:migrate. Existing records are preserved.
CREATE TABLE IF NOT EXISTS properties (
  landlord_id INT UNSIGNED PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  address VARCHAR(500) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  house_rules TEXT,
  photo MEDIUMTEXT,
  FOREIGN KEY (landlord_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS landlord_payment_details (
  landlord_id INT UNSIGNED PRIMARY KEY,
  gcash_name VARCHAR(100) NOT NULL DEFAULT '',
  gcash_number VARCHAR(20) NOT NULL DEFAULT '',
  bank_name VARCHAR(100) NOT NULL DEFAULT '',
  bank_account_name VARCHAR(100) NOT NULL DEFAULT '',
  bank_account_number VARCHAR(50) NOT NULL DEFAULT '',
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
CREATE TABLE IF NOT EXISTS room_gallery_photos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  photo MEDIUMTEXT NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  INDEX idx_room_gallery (room_id, position),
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

CREATE TABLE IF NOT EXISTS maintenance_requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  category ENUM('Plumbing','Electrical','Furniture','Appliance','Other') NOT NULL,
  urgency ENUM('Normal','Urgent') NOT NULL DEFAULT 'Normal',
  status ENUM('Pending','In Progress','Completed') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_maintenance_assignment (assignment_id, created_at),
  FOREIGN KEY (assignment_id) REFERENCES room_assignments(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS maintenance_request_photos (
  request_id INT UNSIGNED NOT NULL PRIMARY KEY,
  issue_photo MEDIUMTEXT NULL,
  completion_photo MEDIUMTEXT NULL,
  FOREIGN KEY (request_id) REFERENCES maintenance_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS maintenance_comments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  request_id INT UNSIGNED NOT NULL,
  tenant_id INT UNSIGNED NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_maintenance_comments_request (request_id, created_at, id),
  FOREIGN KEY (request_id) REFERENCES maintenance_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS announcements (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  landlord_id INT UNSIGNED NOT NULL,
  author_id INT UNSIGNED NULL,
  title VARCHAR(150) NOT NULL,
  body TEXT NOT NULL,
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_announcements_landlord (landlord_id, pinned, created_at),
  INDEX idx_announcements_author (author_id),
  CONSTRAINT fk_announcements_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (landlord_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS announcement_comments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  announcement_id INT UNSIGNED NOT NULL,
  tenant_id INT UNSIGNED NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_announcement_comments_post (announcement_id, created_at, id),
  FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_applications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  tenant_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  email VARCHAR(255) NULL,
  valid_id MEDIUMTEXT NOT NULL,
  valid_id_type VARCHAR(30) NOT NULL,
  notes TEXT NULL,
  status ENUM('Pending','Approved','Rejected','Additional Information Required') NOT NULL DEFAULT 'Pending',
  landlord_message TEXT NULL,
  invitation_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  INDEX idx_applications_tenant (tenant_id, created_at),
  INDEX idx_applications_room (room_id, status, created_at),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
  FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (invitation_id) REFERENCES tenant_invitations(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS application_notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_id INT UNSIGNED NOT NULL,
  recipient_id INT UNSIGNED NOT NULL,
  message VARCHAR(500) NOT NULL,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_application_notifications (recipient_id, read_at, created_at),
  FOREIGN KEY (application_id) REFERENCES room_applications(id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
