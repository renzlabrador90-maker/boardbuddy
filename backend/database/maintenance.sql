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
