-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS site_checkin_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user and grant privileges
CREATE USER IF NOT EXISTS 'site_user'@'%' IDENTIFIED BY 'site_password';
GRANT ALL PRIVILEGES ON site_checkin_dev.* TO 'site_user'@'%';
FLUSH PRIVILEGES;

-- Use the database
USE site_checkin_dev;