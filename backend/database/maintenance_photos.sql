CREATE TABLE IF NOT EXISTS maintenance_request_photos (
  request_id INT UNSIGNED NOT NULL PRIMARY KEY,
  issue_photo MEDIUMTEXT NULL,
  completion_photo MEDIUMTEXT NULL,
  FOREIGN KEY (request_id) REFERENCES maintenance_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB;
