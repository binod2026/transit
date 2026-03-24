-- ============================================
-- RECRUITLY GROUP - DATABASE SCHEMA
-- ============================================
-- Run this file to initialize your database:
-- mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS recruitly_group CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE recruitly_group;

-- -----------------------------------------------
-- USERS TABLE (Admin & Candidates)
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  role ENUM('admin', 'candidate', 'employer') DEFAULT 'candidate',
  is_verified BOOLEAN DEFAULT FALSE,
  verification_token VARCHAR(255),
  reset_password_token VARCHAR(255),
  reset_password_expires DATETIME,
  profile_photo VARCHAR(255),
  cv_file VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- JOB CATEGORIES
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS job_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  icon VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- JOBS TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(250) NOT NULL UNIQUE,
  category_id INT,
  location VARCHAR(150),
  country VARCHAR(100),
  job_type ENUM('full-time', 'part-time', 'contract', 'temporary') DEFAULT 'full-time',
  salary_min DECIMAL(10, 2),
  salary_max DECIMAL(10, 2),
  salary_currency VARCHAR(10) DEFAULT 'NPR',
  description TEXT NOT NULL,
  requirements TEXT,
  benefits TEXT,
  vacancies INT DEFAULT 1,
  deadline DATE,
  is_featured BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  views INT DEFAULT 0,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES job_categories(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- -----------------------------------------------
-- JOB APPLICATIONS TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS job_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  job_id INT NOT NULL,
  user_id INT,
  applicant_name VARCHAR(100) NOT NULL,
  applicant_email VARCHAR(150) NOT NULL,
  applicant_phone VARCHAR(20),
  cover_letter TEXT,
  cv_file VARCHAR(255),
  status ENUM('pending', 'reviewed', 'shortlisted', 'interviewed', 'selected', 'rejected') DEFAULT 'pending',
  notes TEXT,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- -----------------------------------------------
-- SERVICES TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(250) NOT NULL UNIQUE,
  description TEXT,
  icon VARCHAR(100),
  price DECIMAL(10, 2),
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- CONTACTS / INQUIRIES TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(20),
  subject VARCHAR(200),
  message TEXT NOT NULL,
  type ENUM('general', 'employer', 'candidate', 'partnership') DEFAULT 'general',
  status ENUM('new', 'read', 'replied', 'closed') DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- TESTIMONIALS TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS testimonials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  position VARCHAR(150),
  company VARCHAR(150),
  message TEXT NOT NULL,
  photo VARCHAR(255),
  rating TINYINT DEFAULT 5,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- PAYMENT TRANSACTIONS TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  application_id INT,
  service_id INT,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'NPR',
  payment_method ENUM('khalti', 'esewa', 'bank_transfer') NOT NULL,
  transaction_id VARCHAR(255) UNIQUE,
  pidx VARCHAR(255),
  status ENUM('pending', 'initiated', 'completed', 'failed', 'refunded') DEFAULT 'pending',
  payment_details JSON,
  paid_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- -----------------------------------------------
-- BLOG / NEWS TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(250) NOT NULL,
  slug VARCHAR(300) NOT NULL UNIQUE,
  excerpt TEXT,
  content LONGTEXT NOT NULL,
  featured_image VARCHAR(255),
  author_id INT,
  category VARCHAR(100),
  tags VARCHAR(500),
  status ENUM('draft', 'published') DEFAULT 'draft',
  views INT DEFAULT 0,
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
);

-- -----------------------------------------------
-- TEAM MEMBERS TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS team_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  position VARCHAR(150),
  bio TEXT,
  photo VARCHAR(255),
  email VARCHAR(150),
  linkedin_url VARCHAR(255),
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- PARTNER COMPANIES TABLE
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(200) NOT NULL,
  logo VARCHAR(255),
  website_url VARCHAR(255),
  country VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------
-- SEED DATA
-- -----------------------------------------------

-- Default Admin User (password: Admin@123)
INSERT INTO users (full_name, email, password, role, is_verified) VALUES
('Admin User', 'admin@recruitlygroup.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', TRUE);

-- Job Categories
INSERT INTO job_categories (name, slug, icon) VALUES
('Engineering', 'engineering', 'fas fa-cogs'),
('Healthcare', 'healthcare', 'fas fa-heartbeat'),
('Hospitality', 'hospitality', 'fas fa-concierge-bell'),
('Construction', 'construction', 'fas fa-hard-hat'),
('IT & Technology', 'it-technology', 'fas fa-laptop-code'),
('Finance', 'finance', 'fas fa-chart-line'),
('Sales & Marketing', 'sales-marketing', 'fas fa-bullhorn'),
('Security', 'security', 'fas fa-shield-alt');

-- Sample Services
INSERT INTO services (title, slug, description, icon, price, sort_order) VALUES
('Overseas Job Placement', 'overseas-job-placement', 'We connect skilled Nepali workers with top employers across the Middle East, Europe, and Asia.', 'fas fa-globe', 5000.00, 1),
('CV Writing & Career Counseling', 'cv-writing-career-counseling', 'Professional CV writing and career guidance to help you land your dream job abroad.', 'fas fa-file-alt', 1500.00, 2),
('Documentation Assistance', 'documentation-assistance', 'Complete support for passport, visa, and all required documentation for foreign employment.', 'fas fa-folder-open', 2000.00, 3),
('Pre-Departure Training', 'pre-departure-training', 'Comprehensive training programs to prepare candidates for working and living abroad.', 'fas fa-graduation-cap', 3000.00, 4),
('Employer Staffing Solutions', 'employer-staffing-solutions', 'End-to-end manpower recruitment for companies looking to hire skilled Nepali talent.', 'fas fa-building', NULL, 5),
('Medical & Insurance Assistance', 'medical-insurance', 'Medical testing facilitation and insurance support for overseas workers.', 'fas fa-medkit', 1000.00, 6);

-- Sample Testimonials
INSERT INTO testimonials (name, position, company, message, rating) VALUES
('Ram Sharma', 'Civil Engineer', 'Qatar Petroleum', 'Recruitly Group helped me find an excellent engineering job in Qatar. Their process was transparent and professional from start to finish.', 5),
('Sunita Tamang', 'Staff Nurse', 'Royal Hospital, UAE', 'I am grateful to Recruitly Group for helping me secure a nursing position in the UAE. They handled all my documentation perfectly.', 5),
('Bikash Thapa', 'Hotel Manager', 'Marriott Hotels, Saudi Arabia', 'Professional service and excellent support throughout the entire recruitment process. Highly recommended!', 4),
('Puja Rai', 'IT Developer', 'Tech Solutions, Malaysia', 'Found an amazing IT job through Recruitly Group. Their team was supportive every step of the way.', 5);
