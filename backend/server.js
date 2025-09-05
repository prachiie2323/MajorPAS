const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const app = express();
require('dotenv').config();

// Create a simple logging utility
const logger = {
    error: (message, ...args) => console.error(message, ...args),
    warn: (message, ...args) => console.warn(message, ...args),
    // Only log info messages if LOG_LEVEL is set to 'info' in .env
    info: (message, ...args) => {
        if (process.env.LOG_LEVEL === 'info') {
            console.log(message, ...args);
        }
    }
};

// Import email service
const emailService = require('./emailService');

// Middlewares
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Serve static uploaded files

// Add logging middleware
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.url}`);
    next();
});

// Root route handler
app.get('/', (req, res) => {
    res.json({ message: 'Server is running' });
});

// MySQL Connection
let db;
(async () => {
    try {
        db = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'root1234',
            database: 'project_a'
        });
        logger.info('Connected to the MySQL database');
        
        // Ensure required tables exist
        await db.query(`
            CREATE TABLE IF NOT EXISTS project_approvals (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                decided_by INT NOT NULL,
                decision ENUM('approved','rejected') NOT NULL,
                feedback TEXT,
                decided_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id),
                FOREIGN KEY (decided_by) REFERENCES users(id),
                INDEX idx_project (project_id),
                INDEX idx_decided_by (decided_by),
                INDEX idx_decided_at (decided_at)
            )
        `);
        logger.info('Project approvals table ensured');
        
        // Ensure assessment table exists
        await db.query(`
            CREATE TABLE IF NOT EXISTS project_assessments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                assessed_by INT NOT NULL,
                marks INT NOT NULL CHECK (marks >= 0 AND marks <= 100),
                feedback TEXT NOT NULL,
                assessment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id),
                FOREIGN KEY (assessed_by) REFERENCES users(id),
                INDEX idx_project (project_id),
                INDEX idx_assessed_by (assessed_by),
                INDEX idx_assessment_date (assessment_date),
                UNIQUE KEY unique_project_assessment (project_id)
            )
        `);
        logger.info('Project assessments table ensured');
        
        // Ensure projects table has updated_at column
        try {
            await db.query('ALTER TABLE projects ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
            logger.info('Projects table updated_at column ensured');
        } catch (err) {
            // Column might already exist, ignore error
            logger.info('Projects table updated_at column already exists or error ignored');
        }
        
    } catch (error) {
        logger.error('Database connection error:', error);
    }
})();

// Ensure the db object is accessible for your routes
const checkDbConnection = () => {
    if (!db) {
        throw new Error("Database connection is not established.");
    }
};

// Utility: Get user by email
const getUserFromDb = async (email) => {
    const [results] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    return results[0];
};

// JWT Token Generator
const generateToken = (user) => {
    const secret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    return jwt.sign({ userId: user.id, role: user.role }, secret, { expiresIn: '1h' });
};

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'No token provided' 
        });
    }

    try {
        const secret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
        const decoded = jwt.verify(token, secret);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid token' 
        });
    }
};

// Middleware to ensure only faculty (incl. HOD) can access certain routes
const requireFaculty = (req, res, next) => {
    if (!req.user || (req.user.role !== 'faculty' && req.user.role !== 'hod')) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    next();
};

// Get all faculty members
app.get('/api/faculty', verifyToken, async (req, res) => {
    try {
        checkDbConnection();
        const [faculty] = await db.query('SELECT id, full_name, email FROM users WHERE role = "faculty"');
        res.json({
            success: true,
            data: faculty
        });
    } catch (err) {
        logger.error('Error fetching faculty:', err);
        res.status(500).json({
            success: false,
            message: 'Error fetching faculty members'
        });
    }
});

// Import routes
const uploadRoutes = require('./uploadRoutes'); 
app.use('/api', uploadRoutes); // Mount upload routes under /api instead of root

// Messages Routes
app.post('/api/messages', verifyToken, async (req, res) => {
    logger.info('Received message request:', req.body);
    try {
        const { receiver_id, project_id, message } = req.body;
        const sender_id = req.user.userId;

        // Validate required fields
        if (!receiver_id || !project_id || !message) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Insert message into database
        const [result] = await db.query(
            'INSERT INTO messages (sender_id, receiver_id, project_id, message) VALUES (?, ?, ?, ?)',
            [sender_id, receiver_id, project_id, message]
        );

        res.status(201).json({
            success: true,
            message: 'Message sent successfully',
            messageId: result.insertId
        });
    } catch (error) {
        logger.error('Error sending message:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending message. Please try again.'
        });
    }
});

app.get('/api/messages', verifyToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const { project_id } = req.query;

        let query = `
            SELECT m.*, 
                   u1.full_name as sender_name,
                   u2.full_name as receiver_name,
                   p.title as project_title
            FROM messages m
            JOIN users u1 ON m.sender_id = u1.id
            JOIN users u2 ON m.receiver_id = u2.id
            JOIN projects p ON m.project_id = p.id
            WHERE (m.sender_id = ? OR m.receiver_id = ?)
        `;
        const params = [userId, userId];

        if (project_id) {
            query += ' AND m.project_id = ?';
            params.push(project_id);
        }

        query += ' ORDER BY m.created_at DESC';

        const [messages] = await db.query(query, params);

        res.status(200).json({
            success: true,
            data: messages
        });
    } catch (error) {
        logger.error('Error fetching messages:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching messages. Please try again.'
        });
    }
});

app.put('/api/messages/:messageId/read', verifyToken, async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.userId;

        // Update message as read
        const [result] = await db.query(
            'UPDATE messages SET is_read = TRUE WHERE id = ? AND receiver_id = ?',
            [messageId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Message not found or unauthorized'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Message marked as read'
        });
    } catch (error) {
        logger.error('Error marking message as read:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking message as read. Please try again.'
        });
    }
});

// Register Route
app.post('/register', async (req, res) => {
    const { full_name, email, password, role, enrollment_number } = req.body;

    try {
        // Check if user already exists
        const [existingUsers] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUsers.length > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'User with this email already exists' 
            });
        }

        // Special exceptions for specific faculty coordinators
        const specialFacultyEmails = ['kolisir1234@gmail.com', 'yewalesir1234@gmail.com'];
        const isSpecialFaculty = role === 'faculty' && specialFacultyEmails.includes(email.toLowerCase());

        // For faculty users, enforce password format: <firstname>sknscoe
        if (role === 'faculty' && !isSpecialFaculty) {
            const firstName = full_name.trim().toLowerCase().split(' ')[0];
            const expectedPassword = `${firstName}sknscoe`;
            
            if (password !== expectedPassword) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Faculty password must be in format: <firstname>sknscoe' 
                });
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = 'INSERT INTO users (full_name, email, password, role, enrollment_number) VALUES (?, ?, ?, ?, ?)';
        const [result] = await db.query(sql, [full_name, email, hashedPassword, role, role === 'student' ? enrollment_number : null]);
        
        res.status(201).json({ 
            success: true,
            message: 'User registered successfully',
            userId: result.insertId,
            user: {
                id: result.insertId,
                name: full_name,
                email: email,
                role: role
            }
        });
    } catch (err) {
        logger.error('Registration error:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Error registering user' 
        });
    }
});

// Login Route
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Check database connection
        checkDbConnection();
        // Special handling for HOD with fixed credentials
        if (email === 'hod@sknscoe.ac.in' && password === 'hod@123') {
            try {
                // Direct access for HOD
                const [hodUser] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
                
                if (hodUser.length === 0) {
                    // Create HOD user if doesn't exist
                    const hashedPassword = await bcrypt.hash('hod@123', 10);
                    const [result] = await db.query(
                        'INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, ?)',
                        ['HOD Computer Engineering', email, hashedPassword, 'hod']
                    );
                    
                    const newHodUser = {
                        id: result.insertId,
                        full_name: 'HOD Computer Engineering',
                        email: email,
                        role: 'hod'
                    };
                    
                    const token = generateToken(newHodUser);
                    return res.json({
                        success: true,
                        token,
                        user: {
                            id: newHodUser.id,
                            name: newHodUser.full_name,
                            email: newHodUser.email,
                            role: newHodUser.role
                        }
                    });
                } else {
                    const token = generateToken(hodUser[0]);
                    return res.json({
                        success: true,
                        token,
                        user: {
                            id: hodUser[0].id,
                            name: hodUser[0].full_name,
                            email: hodUser[0].email,
                            role: hodUser[0].role
                        }
                    });
                }
            } catch (hodError) {
                logger.error('HOD login error:', hodError);
                return res.status(500).json({
                    success: false,
                    message: 'Error during HOD login: ' + hodError.message
                });
            }
        }

        // Special handling for specific coordinators with fixed credentials
        if (email === 'kolisir1234@gmail.com' && password === 'kolisir@123') {
            // Direct access for Koli sir with specific password
            const [koli] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
            const koliUser = koli[0];
            
            if (koliUser) {
                const token = generateToken(koliUser);
                return res.json({
                    success: true,
                    token,
                    user: {
                        id: koliUser.id,
                        name: koliUser.full_name,
                        email: koliUser.email,
                        role: koliUser.role,
                        enrollment_number: koliUser.enrollment_number
                    }
                });
            }
        }
        
        if (email === 'yewalesir1234@gmail.com' && password === 'yewalesir@123') {
            // Direct access for Yewale sir with specific password
            const [yewale] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
            const yewaleUser = yewale[0];
            
            if (yewaleUser) {
                const token = generateToken(yewaleUser);
                return res.json({
                    success: true,
                    token,
                    user: {
                        id: yewaleUser.id,
                        name: yewaleUser.full_name,
                        email: yewaleUser.email,
                        role: yewaleUser.role,
                        enrollment_number: yewaleUser.enrollment_number
                    }
                });
            }
        }

        // Regular login flow for other users
        const [results] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        const user = results[0];

        if (!user) {
            return res.status(401).json({ 
                success: false,
                message: 'Invalid credentials' 
            });
        }

        // Check password
        const passwordValid = await bcrypt.compare(password, user.password);
        if (!passwordValid) {
            return res.status(401).json({ 
                success: false,
                message: 'Invalid credentials' 
            });
        }

        // Special exceptions for specific faculty coordinators
        const specialFacultyEmails = ['kolisir1234@gmail.com', 'yewalesir1234@gmail.com'];
        const isSpecialFaculty = (user.role === 'faculty' || user.role === 'hod') && specialFacultyEmails.includes(email.toLowerCase());

        // Additional validation for faculty: password must be <firstname>sknscoe
        if (user.role === 'faculty' && !isSpecialFaculty) {
            const firstName = user.full_name.trim().toLowerCase().split(' ')[0];
            const expectedPassword = `${firstName}sknscoe`;
            
            // Check the plain text password against expected format
            if (password !== expectedPassword) {
                return res.status(401).json({ 
                    success: false,
                    message: 'Invalid faculty password format' 
                });
            }
        }

        const token = generateToken(user);
        
        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.full_name,
                email: user.email,
                role: user.role,
                enrollment_number: user.enrollment_number
            }
        });
    } catch (err) {
        logger.error('Login error:', err);
        logger.error('Login error details:', {
            message: err.message,
            stack: err.stack,
            code: err.code,
            sqlMessage: err.sqlMessage
        });
        res.status(500).json({ 
            success: false,
            message: 'Login failed: ' + err.message
        });
    }
});

// Submit Project Route
app.post("/submit-project", verifyToken, async (req, res) => {
    try {
        checkDbConnection();
        logger.info("Received project submission");

        const { 
            title, 
            abstraction, 
            groupMembers, 
            domain, 
            technology, 
            projectType
        } = req.body;

        // Validate required fields
        if (!title || !abstraction || !groupMembers || !domain || !technology || !projectType) {
            return res.status(400).json({ 
                success: false, 
                message: "All fields are required." 
            });
        }

        // Get user information from token
        const [user] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.userId]);
        if (!user[0]) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Insert project into database
        const [result] = await db.query(
            `INSERT INTO projects (
                title, 
                abstraction, 
                group_members, 
                domain, 
                technology, 
                project_type, 
                student_id,
                status,
                submission_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
            [
                title,
                abstraction,
                groupMembers,
                domain,
                technology,
                projectType,
                req.user.userId
            ]
        );

        logger.info('Project inserted successfully');
        
        // Send email notification for project submission
        try {
            await emailService.sendProjectSubmissionEmail(
                user[0].email,
                user[0].full_name,
                title,
                projectType
            );
            logger.info('Project submission email sent');
        } catch (emailError) {
            logger.error('Error sending project submission email:', emailError);
            // Continue with the response even if email fails
        }
        
        res.status(201).json({ 
            success: true, 
            message: "Project submitted successfully.",
            projectId: result.insertId
        });

    } catch (error) {
        logger.error("Error submitting project:", error);
        // Log more detailed error information
        if (error.sql) {
            logger.error("SQL Error:", error.sql);
        }
        if (error.sqlMessage) {
            logger.error("SQL Message:", error.sqlMessage);
        }
        res.status(500).json({ 
            success: false, 
            message: "Error submitting project. Please try again." 
        });
    }
});

// Get Student Projects
app.get('/student-projects/:studentId', verifyToken, async (req, res) => {
    try {
        checkDbConnection();
        const [projects] = await db.query(`
            SELECT 
                p.*,
                f.full_name as faculty_guide_name,
                f.email as faculty_guide_email
            FROM projects p
            LEFT JOIN users f ON p.faculty_guide_id = f.id AND f.role = 'faculty'
            WHERE p.student_id = ?
        `, [req.params.studentId]);
        
        res.json({
            success: true,
            data: projects
        });
    } catch (err) {
        logger.error('Error fetching student projects:', err);
        res.status(500).json({
            success: false,
            message: 'Error fetching student projects'
        });
    }
});

// Get Projects by Type (Faculty)
app.get('/projects/:type', async (req, res) => {
    const { type } = req.params;
    try {
        const [result] = await db.query(`
            SELECT 
                p.*,
                s.full_name AS student_name,
                s.email AS student_email,
                s.enrollment_number,
                f.full_name AS faculty_guide_name,
                f.email AS faculty_guide_email
            FROM projects p
            JOIN users s ON p.student_id = s.id
            LEFT JOIN users f ON p.faculty_guide_id = f.id AND f.role = 'faculty'
            WHERE p.project_type = ?
            ORDER BY p.updated_at DESC, p.id DESC
        `, [type]);
        res.json(result);
    } catch (err) {
        logger.error('Error fetching projects:', err);
        res.status(500).json({ message: 'Error fetching projects' });
    }
});

// Update Project Status with Feedback (Approve/Reject)
app.post('/projects/:status/:projectId', verifyToken, requireFaculty, async (req, res) => {
    const { status, projectId } = req.params;
    const { feedback } = req.body;

    const validStatuses = ['approve', 'reject'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    if (!feedback || feedback.trim() === '') {
        return res.status(400).json({ message: 'Feedback is required' });
    }

    const finalStatus = status === 'approve' ? 'approved' : 'rejected';

    try {
        // Get project details and student information before updating
        const [projectResult] = await db.query(
            'SELECT p.*, u.email, u.full_name FROM projects p JOIN users u ON p.student_id = u.id WHERE p.id = ?',
            [projectId]
        );

        if (projectResult.length === 0) {
            return res.status(404).json({ message: 'Project not found' });
        }

        const project = projectResult[0];

        // Update project status
        const [updateResult] = await db.query(
            'UPDATE projects SET status = ?, feedback = ?, updated_at = NOW() WHERE id = ?',
            [finalStatus, feedback, projectId]
        );

        if (updateResult.affectedRows === 0) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Record approval decision with approver
        try {
            const approverId = req.user.userId;
            if (approverId) {
                await db.query(
                    'INSERT INTO project_approvals (project_id, decided_by, decision, feedback) VALUES (?, ?, ?, ?)',
                    [projectId, approverId, finalStatus, feedback]
                );
                logger.info(`Approval recorded for project ${projectId} by user ${approverId}`);
            }
        } catch (auditErr) {
            logger.error('Error recording approval audit:', auditErr);
            // Continue with the response even if audit fails
        }

        // Send email notification for status update
        try {
            await emailService.sendProjectStatusEmail(
                project.email,
                project.full_name,
                project.title,
                finalStatus,
                feedback
            );
            logger.info(`Project ${finalStatus} email sent`);
        } catch (emailError) {
            logger.error('Error sending project status email:', emailError);
            // Continue with the response even if email fails
        }

        res.status(200).json({ 
            success: true,
            message: `Project ${finalStatus}` 
        });
    } catch (error) {
        logger.error('Error updating project:', error);
        res.status(500).json({ 
            success: false,
            message: 'Internal Server Error' 
        });
    }
});

// HOD Overview endpoints
app.get('/api/hod/overview', verifyToken, requireFaculty, async (req, res) => {
    try {
        checkDbConnection();

        const [counts] = await db.query(`
            SELECT status, COUNT(*) as count
            FROM projects
            GROUP BY status
        `);

        const [byType] = await db.query(`
            SELECT project_type as type, status, COUNT(*) as count
            FROM projects
            GROUP BY project_type, status
        `);

        const [assigned] = await db.query(`
            SELECT COUNT(*) as assigned_count
            FROM projects
            WHERE faculty_guide_id IS NOT NULL
        `);

        const [latestApprovals] = await db.query(`
            SELECT pa.project_id, pa.decision, pa.decided_at, u.full_name AS approver_name
            FROM project_approvals pa
            JOIN users u ON u.id = pa.decided_by
            WHERE pa.id IN (
                SELECT MAX(id) FROM project_approvals GROUP BY project_id
            )
            ORDER BY pa.decided_at DESC
            LIMIT 10
        `);

        res.json({
            success: true,
            data: {
                counts,
                byType,
                assigned: assigned[0]?.assigned_count || 0,
                latestApprovals
            }
        });
    } catch (err) {
        logger.error('Error fetching HOD overview:', err);
        res.status(500).json({ success: false, message: 'Error fetching HOD overview' });
    }
});

app.get('/api/hod/projects', verifyToken, requireFaculty, async (req, res) => {
    try {
        checkDbConnection();
        const { status, type, page = 1, limit = 20 } = req.query;
        const offset = (Math.max(parseInt(page, 10), 1) - 1) * Math.max(parseInt(limit, 10), 1);

        const params = [];
        let where = 'WHERE 1=1';
        if (status) { where += ' AND p.status = ?'; params.push(status); }
        if (type) { where += ' AND p.project_type = ?'; params.push(type); }

        const [rows] = await db.query(
            `SELECT 
                p.*, 
                s.full_name AS student_name,
                s.email AS student_email,
                f.full_name AS faculty_guide_name,
                pa.decision AS last_decision,
                pa.decided_at AS last_decided_at,
                ua.full_name AS approver_name
            FROM projects p
            JOIN users s ON s.id = p.student_id
            LEFT JOIN users f ON f.id = p.faculty_guide_id
            LEFT JOIN (
                SELECT t1.* FROM project_approvals t1
                JOIN (
                    SELECT project_id, MAX(id) AS max_id
                    FROM project_approvals
                    GROUP BY project_id
                ) t2 ON t1.id = t2.max_id
            ) pa ON pa.project_id = p.id
            LEFT JOIN users ua ON ua.id = pa.decided_by
            ${where}
            ORDER BY p.updated_at DESC, p.id DESC
            LIMIT ? OFFSET ?`,
            [...params, Number(limit), Number(offset)]
        );

        const [[{ total }]] = await db.query(
            `SELECT COUNT(*) AS total FROM projects p ${where}`,
            params
        );

        res.json({ success: true, data: rows, pagination: { page: Number(page), limit: Number(limit), total } });
    } catch (err) {
        logger.error('Error fetching HOD projects:', err);
        res.status(500).json({ success: false, message: 'Error fetching projects' });
    }
});

app.get('/api/hod/approvals/:projectId', verifyToken, requireFaculty, async (req, res) => {
    try {
        checkDbConnection();
        const { projectId } = req.params;
        const [history] = await db.query(
            `SELECT pa.*, u.full_name AS approver_name
             FROM project_approvals pa
             JOIN users u ON u.id = pa.decided_by
             WHERE pa.project_id = ?
             ORDER BY pa.decided_at DESC`,
            [projectId]
        );
        res.json({ success: true, data: history });
    } catch (err) {
        logger.error('Error fetching approval history:', err);
        res.status(500).json({ success: false, message: 'Error fetching approval history' });
    }
});

// Faculty Ideas Routes
app.get('/api/ideas', async (req, res) => {
    try {
        checkDbConnection();
        logger.info('Fetching faculty ideas...');
        
        // Check if faculty_ideas table exists
        const [tables] = await db.query("SHOW TABLES LIKE 'faculty_ideas'");
        
        if (tables.length === 0) {
            logger.info('faculty_ideas table does not exist, creating table...');
            // Create the table with created_at column
            await db.query(`
                CREATE TABLE faculty_ideas (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    title VARCHAR(255) NOT NULL,
                    abstract TEXT NOT NULL,
                    domain VARCHAR(100) NOT NULL,
                    faculty_name VARCHAR(255) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
            logger.info('faculty_ideas table created successfully');
            res.json({ success: true, data: [] });
            return;
        }
        
        // Check if created_at column exists
        const [columns] = await db.query("SHOW COLUMNS FROM faculty_ideas LIKE 'created_at'");
        
        if (columns.length === 0) {
            logger.info('created_at column does not exist, adding it to the table...');
            // Add created_at column if it doesn't exist
            await db.query("ALTER TABLE faculty_ideas ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
            logger.info('created_at column added successfully');
            
            // Fetch without ordering by created_at
            const [result] = await db.query('SELECT * FROM faculty_ideas');
            logger.info(`Retrieved ${result.length} faculty ideas`);
            res.json({ success: true, data: result });
            return;
        }
        
        // If created_at column exists, use it for ordering
        const [result] = await db.query('SELECT * FROM faculty_ideas ORDER BY created_at DESC');
        logger.info(`Retrieved ${result.length} faculty ideas`);
        res.json({ success: true, data: result });
    } catch (err) {
        logger.error('Error fetching ideas:', err);
        if (err.code) {
            logger.error('MySQL Error Code:', err.code);
        }
        if (err.sqlMessage) {
            logger.error('SQL Message:', err.sqlMessage);
        }
        if (err.sql) {
            logger.error('SQL Query:', err.sql);
        }
        res.status(500).json({ success: false, message: 'Error fetching ideas: ' + err.message });
    }
});

app.post('/api/ideas', async (req, res) => {
    try {
        checkDbConnection();
        logger.info('Submitting new faculty idea');
        const { title, abstract, domain, faculty_name } = req.body;

        // Validate required fields
        if (!title || !abstract || !domain || !faculty_name) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Insert the idea
        const [result] = await db.query(
            'INSERT INTO faculty_ideas (title, abstract, domain, faculty_name) VALUES (?, ?, ?, ?)',
            [title, abstract, domain, faculty_name]
        );

        logger.info('Faculty idea submitted successfully');
        res.status(201).json({
            success: true,
            message: 'Idea submitted successfully',
            ideaId: result.insertId
        });
    } catch (err) {
        logger.error('Error submitting idea:', err);
        if (err.code) logger.error('MySQL Error Code:', err.code);
        if (err.sqlMessage) logger.error('SQL Message:', err.sqlMessage);
        if (err.sql) logger.error('SQL Query:', err.sql);
        res.status(500).json({
            success: false,
            message: 'Error submitting idea: ' + err.message
        });
    }
});

app.put('/api/ideas/:id', async (req, res) => {
    const { id } = req.params;
    const { title, abstract, domain, faculty_name } = req.body;
    try {
        logger.info(`Updating faculty idea #${id}`);
        const [result] = await db.query(
            'UPDATE faculty_ideas SET title=?, abstract=?, domain=?, faculty_name=? WHERE id=?',
            [title, abstract, domain, faculty_name, id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Idea not found'
            });
        }
        
        logger.info(`Faculty idea #${id} updated successfully`);
        res.status(200).json({
            success: true,
            message: 'Idea updated successfully'
        });
    } catch (err) {
        logger.error('Error updating idea:', err);
        if (err.code) logger.error('MySQL Error Code:', err.code);
        if (err.sqlMessage) logger.error('SQL Message:', err.sqlMessage);
        if (err.sql) logger.error('SQL Query:', err.sql);
        res.status(500).json({
            success: false,
            message: 'Error updating idea: ' + err.message
        });
    }
});

app.delete('/api/ideas/:id', async (req, res) => {
    const { id } = req.params;
    try {
        logger.info(`Deleting faculty idea #${id}`);
        const [result] = await db.query('DELETE FROM faculty_ideas WHERE id=?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Idea not found' 
            });
        }
        logger.info(`Faculty idea #${id} deleted successfully`);
        res.status(200).json({
            success: true,
            message: 'Idea deleted successfully'
        });
    } catch (err) {
        logger.error('Error deleting idea:', err);
        if (err.code) logger.error('MySQL Error Code:', err.code);
        if (err.sqlMessage) logger.error('SQL Message:', err.sqlMessage);
        if (err.sql) logger.error('SQL Query:', err.sql);
        res.status(500).json({
            success: false,
            message: 'Error deleting idea: ' + err.message
        });
    }
});

// File Upload Routes
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Upload directory
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname)); // File name based on timestamp
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf' || 
            file.mimetype === 'application/vnd.ms-powerpoint' || 
            file.mimetype === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
            file.mimetype.startsWith('video/')) {
            cb(null, true);
        } else {
            cb(new Error('Only .pdf, .ppt, .pptx, and video files are allowed!'), false);
        }
    },
    limits: {
        fileSize: 100 * 1024 * 1024, // Increase limit to 100MB for video files
    },
});

// File Upload Route
app.post('/upload-files', upload.fields([
    { name: 'pptFile', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 }
]), (req, res) => {
    res.send('Files uploaded successfully');
});

// Project Video Upload Route
app.post('/upload-project-video', verifyToken, upload.single('videoFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No video file provided.'
            });
        }

        const { projectId } = req.body;
        
        if (!projectId) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required.'
            });
        }

        // Get project details
        const [projectResults] = await db.query(
            'SELECT * FROM projects WHERE id = ? AND student_id = ?',
            [projectId, req.user.userId]
        );

        if (projectResults.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Project not found or you do not have permission to update it.'
            });
        }

        const project = projectResults[0];

        // Verify project is approved
        if (project.status !== 'approved') {
            return res.status(400).json({
                success: false,
                message: 'Only approved projects can have videos uploaded.'
            });
        }

        // Create video URL (file path)
        const videoUrl = `/uploads/${req.file.filename}`;

        // Update project record with video URL
        await db.query(
            'UPDATE projects SET video_url = ?, updated_at = NOW() WHERE id = ?',
            [videoUrl, projectId]
        );

        // Get user information from token
        const [user] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.userId]);
        if (!user[0]) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Send email notification for video submission
        try {
            await emailService.sendVideoSubmissionEmail(
                user[0].email,
                user[0].full_name,
                project.title,
                project.project_type
            );
            logger.info('Video submission email sent');
        } catch (emailError) {
            logger.error('Error sending video submission email:', emailError);
            // Continue with the response even if email fails
        }

        res.status(200).json({
            success: true,
            message: 'Project video uploaded successfully.',
            videoUrl: videoUrl
        });
    } catch (error) {
        logger.error('Error uploading project video:', error);
        res.status(500).json({
            success: false,
            message: 'Error uploading project video. Please try again.',
            error: error.message
        });
    }
});

// Test Email Configuration Route
app.post('/test-email', async (req, res) => {
    const { email } = req.body;
    
    if (!email) {
        return res.status(400).json({ 
            success: false, 
            message: 'Email address is required' 
        });
    }
    
    try {
        // Verify connection first
        const connectionVerified = await emailService.verifyConnection();
        if (!connectionVerified) {
            return res.status(500).json({
                success: false,
                message: 'Email server connection failed. Check server logs for details.',
                env: {
                    // Safely expose partial email config for debugging (hide actual password)
                    EMAIL_USER: process.env.EMAIL_USER || 'not set',
                    EMAIL_PASSWORD: process.env.EMAIL_PASSWORD ? '********' : 'not set',
                    MAILTRAP_USER: process.env.MAILTRAP_USER ? 'configured' : 'not set'
                }
            });
        }
        
        // Attempt to send test email
        const emailSent = await emailService.testEmailService(email);
        
        if (emailSent) {
            res.status(200).json({ 
                success: true, 
                message: 'Test email sent successfully' 
            });
        } else {
            res.status(500).json({ 
                success: false, 
                message: 'Failed to send test email. Check server logs for details.' 
            });
        }
    } catch (error) {
        logger.error('Test email error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error sending test email: ' + error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// API Health Check
app.get('/api/healthcheck', (req, res) => {
    res.status(200).json({ 
        status: 'ok', 
        message: 'Server is running properly'
    });
});

// Delete Project Route
app.delete("/delete-project/:projectId", verifyToken, async (req, res) => {
    try {
        checkDbConnection();
        logger.info("Received project deletion request");

        const projectId = req.params.projectId;
        
        // Verify that the project exists and belongs to this user
        const [projectCheck] = await db.query(
            'SELECT * FROM projects WHERE id = ? AND student_id = ?',
            [projectId, req.user.userId]
        );

        if (projectCheck.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Project not found or you do not have permission to delete it'
            });
        }

        // Only allow deletion of rejected projects
        if (projectCheck[0].status !== 'rejected') {
            return res.status(400).json({
                success: false,
                message: 'Only rejected projects can be deleted'
            });
        }

        // Delete the project
        const [result] = await db.query(
            'DELETE FROM projects WHERE id = ? AND student_id = ?',
            [projectId, req.user.userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Failed to delete project'
            });
        }

        logger.info(`Project ${projectId} deleted successfully`);
        
        res.status(200).json({ 
            success: true, 
            message: "Project deleted successfully"
        });

    } catch (error) {
        logger.error("Error deleting project:", error);
        // Log more detailed error information
        if (error.sql) {
            logger.error("SQL Error:", error.sql);
        }
        if (error.sqlMessage) {
            logger.error("SQL Message:", error.sqlMessage);
        }
        res.status(500).json({ 
            success: false, 
            message: "Error deleting project. Please try again." 
        });
    }
});

// Check Email Route
app.post('/check-email', async (req, res) => {
    const { email } = req.body;

    try {
        if (!email) {
            return res.status(400).json({ exists: false });
        }

        const [results] = await db.query('SELECT id, full_name, role FROM users WHERE email = ?', [email]);
        const user = results[0];

        if (user) {
            res.json({
                exists: true,
                role: user.role,
                userDetails: {
                    id: user.id,
                    full_name: user.full_name
                }
            });
        } else {
            res.json({ exists: false });
        }
    } catch (err) {
        logger.error('Error checking email:', err);
        res.status(500).json({ 
            exists: false,
            message: 'Error checking email'
        });
    }
});

// Create Schedule Route
app.post('/create-schedule', async (req, res) => {
    try {
        checkDbConnection();
        
        const { title, date, startTime, endTime, description, type } = req.body;
        
        // Validate required fields
        if (!title || !date || !startTime || !endTime || !type) {
            return res.status(400).json({
                success: false,
                message: 'All required fields must be provided.'
            });
        }
        
        // Insert schedule into database
        const [result] = await db.query(
            `INSERT INTO schedules (
                title,
                date,
                start_time,
                end_time,
                description,
                project_type,
                created_at
            ) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
            [title, date, startTime, endTime, description, type]
        );
        
        if (result.affectedRows === 1) {
            res.status(201).json({
                success: true,
                message: "Schedule created successfully",
                scheduleId: result.insertId
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Failed to create schedule"
            });
        }
    } catch (error) {
        logger.error("Error creating schedule:", error);
        res.status(500).json({
            success: false,
            message: "Error creating schedule. Please try again."
        });
    }
});

// Get Schedules Route
app.get('/schedules', async (req, res) => {
    try {
        checkDbConnection();
        
        const { type, date } = req.query;
        
        let query = 'SELECT * FROM schedules';
        const params = [];
        
        if (type && date) {
            query += ' WHERE project_type = ? AND date = ?';
            params.push(type, date);
        } else if (type) {
            query += ' WHERE project_type = ?';
            params.push(type);
        } else if (date) {
            query += ' WHERE date = ?';
            params.push(date);
        }
        
        query += ' ORDER BY date ASC, start_time ASC';
        
        const [schedules] = await db.query(query, params);
        
        res.status(200).json({
            success: true,
            data: schedules
        });
    } catch (error) {
        logger.error("Error fetching schedules:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching schedules. Please try again."
        });
    }
});

// Get Schedule by Month Route
app.get('/schedules/month', async (req, res) => {
    try {
        checkDbConnection();
        
        const { type, year, month } = req.query;
        
        if (!year || !month) {
            return res.status(400).json({
                success: false,
                message: "Year and month are required parameters."
            });
        }
        
        // Format: Dates in the specified month and year
        // MySQL DATE_FORMAT will format the date as YYYY-MM
        let query = `SELECT * FROM schedules WHERE DATE_FORMAT(date, '%Y-%m') = ?`;
        const params = [`${year}-${month.padStart(2, '0')}`];
        
        if (type) {
            query += ' AND project_type = ?';
            params.push(type);
        }
        
        query += ' ORDER BY date ASC, start_time ASC';
        
        const [schedules] = await db.query(query, params);
        
        // Group schedules by date for calendar display
        const groupedSchedules = {};
        
        schedules.forEach(schedule => {
            // Extract day from date
            const day = new Date(schedule.date).getDate();
            
            if (!groupedSchedules[day]) {
                groupedSchedules[day] = [];
            }
            
            groupedSchedules[day].push(schedule);
        });
        
        res.status(200).json({
            success: true,
            data: groupedSchedules
        });
    } catch (error) {
        logger.error("Error fetching schedules by month:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching schedules. Please try again."
        });
    }
});

// Assign faculty guide to project
app.post('/api/projects/:projectId/assign-guide', verifyToken, async (req, res) => {
    const { projectId } = req.params;
    const { facultyId } = req.body;

    try {
        // Check if project exists and is approved
        const [project] = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
        if (!project[0]) {
            return res.status(404).json({
                success: false,
                message: 'Project not found'
            });
        }

        if (project[0].status !== 'approved') {
            return res.status(400).json({
                success: false,
                message: 'Can only assign guide to approved projects'
            });
        }

        // Check if faculty exists
        const [faculty] = await db.query('SELECT * FROM users WHERE id = ? AND role = "faculty"', [facultyId]);
        if (!faculty[0]) {
            return res.status(404).json({
                success: false,
                message: 'Faculty not found'
            });
        }

        // Update project with faculty guide
        await db.query('UPDATE projects SET faculty_guide_id = ? WHERE id = ?', [facultyId, projectId]);

        res.json({
            success: true,
            message: 'Faculty guide assigned successfully'
        });
    } catch (err) {
        logger.error('Error assigning faculty guide:', err);
        res.status(500).json({
            success: false,
            message: 'Error assigning faculty guide'
        });
    }
});

// Get Faculty's Assigned Projects
app.get('/faculty-projects/:facultyId', verifyToken, async (req, res) => {
    try {
        checkDbConnection();
        const [projects] = await db.query(`
            SELECT 
                p.*,
                u.full_name as student_name,
                u.email as student_email,
                u.enrollment_number
            FROM projects p
            JOIN users u ON p.student_id = u.id
            WHERE p.faculty_guide_id = ? AND p.project_type = ?
        `, [req.params.facultyId, req.query.type || 'miniproject']);
        
        res.json({
            success: true,
            data: projects
        });
    } catch (err) {
        logger.error('Error fetching faculty projects:', err);
        res.status(500).json({
            success: false,
            message: 'Error fetching faculty projects'
        });
    }
});

// Get projects for assessment (approved projects that haven't been assessed yet)
app.get('/projects/assessment', verifyToken, requireFaculty, async (req, res) => {
    try {
        checkDbConnection();
        const [projects] = await db.query(`
            SELECT 
                p.*,
                u.full_name as student_name,
                u.email as student_email,
                u.enrollment_number
            FROM projects p
            JOIN users u ON p.student_id = u.id
            LEFT JOIN project_assessments pa ON p.id = pa.project_id
            WHERE p.status = 'approved' 
            AND pa.id IS NULL
            ORDER BY p.created_at DESC
        `);
        
        res.json(projects);
    } catch (err) {
        logger.error('Error fetching projects for assessment:', err);
        res.status(500).json({
            success: false,
            message: 'Error fetching projects for assessment'
        });
    }
});

// Submit assessment for a project
app.post('/assessment/:projectId', verifyToken, requireFaculty, async (req, res) => {
    const { projectId } = req.params;
    const { marks, feedback, assessment_date } = req.body;
    const facultyId = req.user.userId;

    try {
        checkDbConnection();

        // Validate input
        if (!marks || !feedback) {
            return res.status(400).json({
                success: false,
                message: 'Marks and feedback are required'
            });
        }

        if (marks < 0 || marks > 100) {
            return res.status(400).json({
                success: false,
                message: 'Marks must be between 0 and 100'
            });
        }

        // Check if project exists and is approved
        const [project] = await db.query('SELECT * FROM projects WHERE id = ? AND status = "approved"', [projectId]);
        if (!project[0]) {
            return res.status(404).json({
                success: false,
                message: 'Project not found or not approved'
            });
        }

        // Check if assessment already exists
        const [existingAssessment] = await db.query('SELECT * FROM project_assessments WHERE project_id = ?', [projectId]);
        if (existingAssessment[0]) {
            return res.status(400).json({
                success: false,
                message: 'Assessment already exists for this project'
            });
        }

        // Insert assessment
        await db.query(`
            INSERT INTO project_assessments (project_id, assessed_by, marks, feedback, assessment_date)
            VALUES (?, ?, ?, ?, ?)
        `, [projectId, facultyId, marks, feedback, assessment_date || new Date()]);

        res.json({
            success: true,
            message: 'Assessment submitted successfully'
        });
    } catch (err) {
        logger.error('Error submitting assessment:', err);
        res.status(500).json({
            success: false,
            message: 'Error submitting assessment'
        });
    }
});

// Get assessment for a project (for viewing)
app.get('/assessment/:projectId', verifyToken, async (req, res) => {
    const { projectId } = req.params;

    try {
        checkDbConnection();
        const [assessment] = await db.query(`
            SELECT 
                pa.*,
                u.full_name as assessor_name
            FROM project_assessments pa
            JOIN users u ON pa.assessed_by = u.id
            WHERE pa.project_id = ?
        `, [projectId]);

        if (!assessment[0]) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found'
            });
        }

        res.json({
            success: true,
            data: assessment[0]
        });
    } catch (err) {
        logger.error('Error fetching assessment:', err);
        res.status(500).json({
            success: false,
            message: 'Error fetching assessment'
        });
    }
});

// Run Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
    logger.info(`Log level: ${process.env.LOG_LEVEL || 'warn/error (default)'}`);
});
