# Email Notification System for Project Approval System

This document explains how to set up and verify the email notification system in the Project Approval System.

## What Email Notifications Are Set Up

The system sends automated emails for the following events:

1. **Project Submission**: When a student submits a new project
2. **Project Approval**: When faculty approves a student's project
3. **Project Rejection**: When faculty rejects a student's project with feedback

## How to Configure Email Credentials

1. Create a `.env` file in the project root directory with the following content:

```
PORT=5000
JWT_SECRET=your_secret_jwt_key_here
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password_here
```

2. If using Gmail:
   - Use your Gmail address as `EMAIL_USER`
   - For `EMAIL_PASSWORD`, you need to create an App Password:
     - Go to your Google Account → Security
     - Under "Signing in to Google," select "App passwords"
     - Generate a new app password for "Mail" and use it here
   - Regular Gmail password won't work due to Google's security settings

3. Restart the server after updating the `.env` file:
   ```
   npm run start
   ```

## How to Verify Email Functionality

There are two ways to test the email functionality:

### Method 1: Using the Email Test Page

1. Navigate to `/email-test` in your browser (e.g., http://localhost:3000/email-test)
2. Enter your email address in the form
3. Click "Send Test Email"
4. Check your inbox for the test email
5. If you don't receive the email:
   - Check the server logs for any error messages
   - Verify your `.env` configuration
   - Make sure you're using an app password if using Gmail

### Method 2: Using the Admin Settings Page

1. Navigate to `/admin-settings` in your browser (e.g., http://localhost:3000/admin-settings)
2. Use the "Test Email Configuration" section to send a test email
3. The page includes additional troubleshooting information

## Trigger Points for Email Notifications

Emails are automatically sent at these points in the application flow:

1. When a student submits a project via the submission form in StudentDashboard
2. When faculty approves or rejects a project via faculty dashboard

## Server Logs

If emails aren't being sent, check the server console logs for error messages related to the email service. Common errors include:

- Invalid credentials
- Authentication errors
- Connection issues

## Customizing Email Templates

The email templates are defined in `backend/emailService.js`. You can modify the HTML content of the emails by editing the template strings in this file.

## Testing in Production

Before deploying to production:

1. Ensure your email service can handle the expected volume of emails
2. Consider rate limiting to prevent overloading the email service
3. Add monitoring to track email delivery success rates 