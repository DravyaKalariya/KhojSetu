-- ============================================================================
-- KhojSetu - Sample Test Data
-- Note: Run database.sql first, then run this file.
-- Demo password for sample accounts below is: campus123
-- (Hashed with bcrypt; you can also register fresh accounts via /register.html)
-- ============================================================================

USE khojsetu;

-- Sample Student & Admin Accounts
-- Password for both accounts: campus123
INSERT IGNORE INTO students (id, name, student_id, email, phone, password_hash, role) VALUES
(1, 'Aarav Sharma', 'CSE2026001', 'aarav@college.edu', '9876543210', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student'),
(2, 'Priya Verma', 'ECE2026014', 'priya@college.edu', '9812345678', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student');

-- Sample Lost & Found Items
INSERT IGNORE INTO items (id, item_name, type, category, location, item_date, image_path, description, collection_location, status, reported_by) VALUES
(1, 'Casio fx-991EX Scientific Calculator', 'lost', 'Electronics', 'Engineering Block A', '2026-12-18', NULL, 'Black scientific calculator with a small name sticker on the back cover. Lost after Maths lecture.', NULL, 'Lost', 1),
(2, 'College Student ID Card', 'found', 'ID Cards', 'Central Library', '2026-12-19', NULL, 'Found near the second-floor reading tables. Belongs to a first-year Mechanical student.', 'Central Library Help Desk', 'Found', 2),
(3, 'Data Structures Textbook', 'lost', 'Books', 'Cafeteria', '2026-12-20', NULL, 'Green paperback textbook with handwritten sticky notes inside Chapter 3.', NULL, 'Lost', 1),
(4, 'Navy Blue Wildcraft Backpack', 'found', 'Bags', 'Main Auditorium', '2026-12-20', NULL, 'Left behind near row G after the orientation seminar. Contains a notebook.', 'Student Affairs Office (Block C)', 'Found', 2),
(5, 'Stainless Steel Water Bottle', 'found', 'Accessories', 'Engineering Block A', '2026-12-22', NULL, 'Silver 750ml bottle with a college tech-fest sticker on the side.', 'Block A Security Cabin', 'Found', 2),
(6, 'Grey Zip-Up College Hoodie', 'lost', 'Clothing', 'Sports Complex', '2026-12-22', NULL, 'Medium size grey hoodie left on the bleachers during evening practice.', NULL, 'Returned', 1);
