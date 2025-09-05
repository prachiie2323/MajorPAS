const nodemailer = require('nodemailer');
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

// Create reusable transporter object using SMTP transport
let transporter;

// Check if using Mailtrap (for testing)
if (process.env.MAILTRAP_USER && process.env.MAILTRAP_PASS) {
    // Mailtrap configuration - great for testing
    transporter = nodemailer.createTransport({
        host: "smtp.mailtrap.io",
        port: 2525,
        auth: {
            user: process.env.MAILTRAP_USER,
            pass: process.env.MAILTRAP_PASS
        }
    });
    logger.info('Using Mailtrap for email testing');
}
// Check which email provider to use based on the EMAIL_USER
else if (process.env.EMAIL_USER && process.env.EMAIL_USER.includes('outlook.com')) {
    // Outlook/Office365 configuration
    transporter = nodemailer.createTransport({
        host: 'smtp-mail.outlook.com',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        },
        tls: {
            ciphers: 'SSLv3'
        },
        debug: process.env.LOG_LEVEL === 'info' // Only debug if log level is info
    });
    logger.info('Using Outlook/Office365 for emails');
} else {
    // Default Gmail configuration
    transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true, // use SSL
        auth: {
            user: process.env.EMAIL_USER || 'your-email@gmail.com',
            pass: process.env.EMAIL_PASSWORD || 'your-app-password'
        },
        debug: process.env.LOG_LEVEL === 'info', // Only debug if log level is info
        logger: process.env.LOG_LEVEL === 'info' // Only log if log level is info
    });
    logger.info('Using Gmail for emails');
}

// Function to send project submission confirmation email
const sendProjectSubmissionEmail = async (studentEmail, studentName, projectTitle, projectType) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: studentEmail,
            subject: 'Project Submission Confirmation',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
                    <div style="background-color: #0a192f; padding: 15px; border-radius: 5px 5px 0 0;">
                        <h2 style="color: #64ffda; margin: 0; text-align: center;">Project Submission Confirmation</h2>
                    </div>
                    <div style="padding: 20px;">
                        <p>Hello <strong>${studentName}</strong>,</p>
                        <p>Your project has been successfully submitted to the Project Approval System.</p>
                        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
                            <p style="margin: 5px 0;"><strong>Project Title:</strong> ${projectTitle}</p>
                            <p style="margin: 5px 0;"><strong>Project Type:</strong> ${projectType}</p>
                            <p style="margin: 5px 0;"><strong>Status:</strong> <span style="color: #f39c12; font-weight: bold;">Pending Review</span></p>
                        </div>
                        <p>You will receive another email notification when your project has been reviewed by faculty.</p>
                        <p>Thank you for using our Project Approval System.</p>
                        <p>Best regards,<br>Project Approval Team</p>
                    </div>
                    <div style="background-color: #f8f9fa; padding: 10px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 5px 5px;">
                        <p>&copy; ${new Date().getFullYear()} Project Approval System. All rights reserved.</p>
                    </div>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        logger.info('Project submission email sent: %s', info.messageId);
        return true;
    } catch (error) {
        logger.error('Error sending project submission email:', error);
        return false;
    }
};

// Function to send project status update email
const sendProjectStatusEmail = async (studentEmail, studentName, projectTitle, status, feedback) => {
    try {
        // Determine status color and text
        let statusColor, statusText;
        switch (status) {
            case 'approved':
                statusColor = '#2ecc71'; // Green
                statusText = 'Approved';
                break;
            case 'rejected':
                statusColor = '#e74c3c'; // Red
                statusText = 'Rejected';
                break;
            default:
                statusColor = '#f39c12'; // Orange/Amber
                statusText = 'Pending Review';
        }

        const mailOptions = {
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: studentEmail,
            subject: `Project ${statusText} - ${projectTitle}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
                    <div style="background-color: #0a192f; padding: 15px; border-radius: 5px 5px 0 0;">
                        <h2 style="color: #64ffda; margin: 0; text-align: center;">Project Status Update</h2>
                    </div>
                    <div style="padding: 20px;">
                        <p>Hello <strong>${studentName}</strong>,</p>
                        <p>There has been an update regarding your project submission.</p>
                        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
                            <p style="margin: 5px 0;"><strong>Project Title:</strong> ${projectTitle}</p>
                            <p style="margin: 5px 0;"><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></p>
                            ${feedback ? `<p style="margin: 15px 0 5px;"><strong>Faculty Feedback:</strong></p><p style="background-color: white; padding: 10px; border-left: 3px solid #0a192f; margin: 5px 0;">${feedback}</p>` : ''}
                        </div>
                        ${status === 'approved' ? 
                            `<p>Congratulations! Your project has been approved by the faculty. You may now proceed with the next steps as per the course guidelines.</p>` : 
                            status === 'rejected' ? 
                            `<p>Unfortunately, your project has been rejected. Please review the feedback provided by the faculty and make necessary revisions before resubmitting.</p>` : 
                            `<p>Your project is currently under review. You will be notified once the faculty has evaluated your submission.</p>`
                        }
                        <p>Thank you for using our Project Approval System.</p>
                        <p>Best regards,<br>Project Approval Team</p>
                    </div>
                    <div style="background-color: #f8f9fa; padding: 10px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 5px 5px;">
                        <p>&copy; ${new Date().getFullYear()} Project Approval System. All rights reserved.</p>
                    </div>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        logger.info('Project status email sent: %s', info.messageId);
        return true;
    } catch (error) {
        logger.error('Error sending project status email:', error);
        return false;
    }
};

// Function to send video submission notification email
const sendVideoSubmissionEmail = async (studentEmail, studentName, projectTitle, projectType) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: studentEmail,
            subject: 'Project Video Submitted Successfully',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
                    <div style="background-color: #0a192f; padding: 15px; border-radius: 5px 5px 0 0;">
                        <h2 style="color: #64ffda; margin: 0; text-align: center;">Project Video Submitted</h2>
                    </div>
                    <div style="padding: 20px;">
                        <p>Hello <strong>${studentName}</strong>,</p>
                        <p>Your demonstration video for the following project has been successfully submitted:</p>
                        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
                            <p style="margin: 5px 0;"><strong>Project Title:</strong> ${projectTitle}</p>
                            <p style="margin: 5px 0;"><strong>Project Type:</strong> ${projectType}</p>
                            <p style="margin: 5px 0;"><strong>Status:</strong> <span style="color: #2ecc71; font-weight: bold;">Video Submitted</span></p>
                        </div>
                        <p>Your faculty will review your project demonstration video. Thank you for completing this final step in your project submission.</p>
                        <p>Best regards,<br>Project Approval Team</p>
                    </div>
                    <div style="background-color: #f8f9fa; padding: 10px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 5px 5px;">
                        <p>&copy; ${new Date().getFullYear()} Project Approval System. All rights reserved.</p>
                    </div>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        logger.info('Video submission email sent: %s', info.messageId);
        return true;
    } catch (error) {
        logger.error('Error sending video submission email:', error);
        return false;
    }
};

// Test function to verify email configuration
const testEmailService = async (testEmail) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: testEmail,
            subject: 'Email Service Test',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
                    <h2 style="color: #0a192f;">Email Service Test</h2>
                    <p>This is a test email to verify that the email service for the Project Approval System is working correctly.</p>
                    <p>If you received this email, the email service is configured properly.</p>
                    <p>Time: ${new Date().toLocaleString()}</p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        logger.info('Test email sent: %s', info.messageId);
        return true;
    } catch (error) {
        logger.error('Error sending test email:', error);
        return false;
    }
};

// Verify email configuration on startup
const verifyConnection = async () => {
    try {
        // Verify SMTP connection configuration
        await transporter.verify();
        logger.info('✅ Email server connection verified - ready to send emails');
        return true;
    } catch (error) {
        logger.error('❌ Email server connection failed:', error);
        logger.error('Please check your email configuration in the .env file');
        return false;
    }
};

// Don't call verification on module load - let it be called manually when needed
// This prevents the server from crashing during startup

module.exports = {
    sendProjectSubmissionEmail,
    sendProjectStatusEmail,
    sendVideoSubmissionEmail,
    testEmailService,
    verifyConnection
}; 