-- Optional: the server creates all of this automatically on first start.
CREATE DATABASE IF NOT EXISTS visitor_slideshow CHARACTER SET utf8mb4;
USE visitor_slideshow;
CREATE TABLE IF NOT EXISTS visitors(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(60) NOT NULL, email VARCHAR(120) NOT NULL UNIQUE, visits INT DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, last_visit TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS photos(id INT AUTO_INCREMENT PRIMARY KEY, visitor_id INT NOT NULL, filename VARCHAR(80) NOT NULL, status ENUM('pending','approved','hidden') DEFAULT 'approved', consent_at DATETIME NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(status,id), FOREIGN KEY(visitor_id) REFERENCES visitors(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS settings(k VARCHAR(40) PRIMARY KEY, v VARCHAR(100) NOT NULL);
INSERT IGNORE INTO settings VALUES('slide_seconds','8');
