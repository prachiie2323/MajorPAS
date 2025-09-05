-- Add video_url and updated_at columns to projects table
ALTER TABLE projects 
ADD COLUMN video_url VARCHAR(255) DEFAULT NULL, 
ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- This script can be executed on the database using:
-- mysql -u root -proot1234 project_a < db_migration.sql 