CREATE TABLE IF NOT EXISTS room_gallery_photos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  photo MEDIUMTEXT NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  INDEX idx_room_gallery (room_id, position),
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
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
