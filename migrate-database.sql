-- Site Checkin Database Migration Script
-- Run this after creating the RDS instance

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS site_checkin_prod;
USE site_checkin_prod;

-- Create contractors table
CREATE TABLE IF NOT EXISTS contractors (
    id VARCHAR(255) PRIMARY KEY,
    phone VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255),
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_phone (phone)
);

-- Create sites table
CREATE TABLE IF NOT EXISTS sites (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    managerName VARCHAR(255) NOT NULL,
    managerPhone VARCHAR(20) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create checkins table
CREATE TABLE IF NOT EXISTS checkins (
    id VARCHAR(255) PRIMARY KEY,
    contractorId VARCHAR(255) NOT NULL,
    siteId VARCHAR(255) NOT NULL,
    checkinTime TIMESTAMP NOT NULL,
    expectedCheckoutTime TIMESTAMP NOT NULL,
    actualCheckoutTime TIMESTAMP NULL,
    status ENUM('checked_in', 'checked_out') DEFAULT 'checked_in',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (contractorId) REFERENCES contractors(id) ON DELETE CASCADE,
    FOREIGN KEY (siteId) REFERENCES sites(id) ON DELETE CASCADE,
    INDEX idx_contractor (contractorId),
    INDEX idx_site (siteId),
    INDEX idx_status (status),
    INDEX idx_checkin_time (checkinTime)
);

-- Insert sample sites
INSERT IGNORE INTO sites (id, name, address, managerName, managerPhone) VALUES
('site1', 'Downtown Construction Site', '123 Main St, Downtown, NY 10001', 'John Smith', '5551234567'),
('site2', 'Riverside Office Complex', '456 River Ave, Riverside, NY 10002', 'Sarah Johnson', '5559876543'),
('site3', 'Industrial Park Warehouse', '789 Industrial Blvd, Industrial Park, NY 10003', 'Mike Davis', '5555551234');

-- Set timezone to UTC for consistent storage
SET time_zone = '+00:00';

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_checkins_contractor_status ON checkins(contractorId, status);
CREATE INDEX IF NOT EXISTS idx_checkins_site_date ON checkins(siteId, DATE(checkinTime));

COMMIT;