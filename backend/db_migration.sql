-- Add faculty_guide_id column to projects table
ALTER TABLE projects ADD COLUMN faculty_guide_id INT;
ALTER TABLE projects ADD FOREIGN KEY (faculty_guide_id) REFERENCES users(id); 