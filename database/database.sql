-- ============================================================================
-- KhojSetu - Campus Lost & Found MySQL Database Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS khojsetu;
USE khojsetu;

-- 1. Students & Administrators Table
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  student_id VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  phone VARCHAR(15) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Lost & Found Items Table
CREATE TABLE IF NOT EXISTS items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_name VARCHAR(150) NOT NULL,
  type ENUM('lost', 'found') NOT NULL,
  category ENUM(
    'Electronics',
    'Books',
    'ID Cards',
    'Bags',
    'Accessories',
    'Clothing',
    'Stationery',
    'Keys',
    'Others'
  ) NOT NULL,
  location VARCHAR(150) NOT NULL,
  item_date DATE NOT NULL,
  image_path VARCHAR(255) DEFAULT NULL,
  description TEXT NOT NULL,
  collection_location VARCHAR(150) DEFAULT NULL,
  status ENUM('Lost', 'Found', 'Claimed', 'Returned') NOT NULL DEFAULT 'Lost',
  reported_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_items_student
    FOREIGN KEY (reported_by) REFERENCES students(id)
    ON DELETE CASCADE
);

-- 3. Ownership Claims Table
CREATE TABLE IF NOT EXISTS claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id INT NOT NULL,
  student_id INT NOT NULL,
  ownership_details TEXT NOT NULL,
  status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  admin_response TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_claims_item
    FOREIGN KEY (item_id) REFERENCES items(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_claims_student
    FOREIGN KEY (student_id) REFERENCES students(id)
    ON DELETE CASCADE,
  -- Prevent duplicate claims by the same student on the same item
  CONSTRAINT uq_claim_item_student UNIQUE (item_id, student_id)
);
