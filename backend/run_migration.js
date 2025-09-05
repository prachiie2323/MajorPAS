const mysql = require('mysql2/promise');

async function runMigration() {
    try {
        // Create connection
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'root1234',
            database: 'project_a'
        });

        console.log('Connected to database');

        // Check if column exists
        const [columns] = await connection.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = 'project_a' 
            AND TABLE_NAME = 'projects' 
            AND COLUMN_NAME = 'faculty_guide_id'
        `);

        if (columns.length === 0) {
            // Add faculty_guide_id column
            await connection.query(`
                ALTER TABLE projects 
                ADD COLUMN faculty_guide_id INT
            `);

            // Add foreign key constraint
            await connection.query(`
                ALTER TABLE projects 
                ADD CONSTRAINT fk_faculty_guide 
                FOREIGN KEY (faculty_guide_id) 
                REFERENCES users(id)
            `);

            console.log('Added faculty_guide_id column and foreign key constraint');
        } else {
            console.log('faculty_guide_id column already exists');
        }

        console.log('Migration completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

runMigration(); 