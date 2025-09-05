import React, { useState } from 'react';
import axios from 'axios';
import './AdminSettings.css';

const AdminSettings = () => {
    const [testEmail, setTestEmail] = useState('');
    const [emailStatus, setEmailStatus] = useState({ message: '', type: '' });
    const [loading, setLoading] = useState(false);

    const handleTestEmail = async (e) => {
        e.preventDefault();
        setLoading(true);
        setEmailStatus({ message: '', type: '' });

        if (!testEmail || !testEmail.includes('@')) {
            setEmailStatus({
                message: 'Please enter a valid email address',
                type: 'error'
            });
            setLoading(false);
            return;
        }

        try {
            const response = await axios.post('http://localhost:5000/test-email', { email: testEmail });
            
            if (response.data.success) {
                setEmailStatus({
                    message: `Test email sent successfully to ${testEmail}. Please check your inbox.`,
                    type: 'success'
                });
            } else {
                setEmailStatus({
                    message: response.data.message || 'Failed to send test email',
                    type: 'error'
                });
            }
        } catch (error) {
            console.error('Error testing email:', error);
            setEmailStatus({
                message: error.response?.data?.message || 'Error testing email configuration',
                type: 'error'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-settings-container">
            <div className="settings-header">
                <h2>Admin Settings</h2>
                <p>Configure system settings and test functionality</p>
            </div>

            <div className="settings-section">
                <h3>Email Notifications</h3>
                <p>The system sends automated emails for the following events:</p>
                <ul className="email-events-list">
                    <li>
                        <div className="event-icon"><i className="fas fa-paper-plane"></i></div>
                        <div className="event-details">
                            <h4>Project Submission</h4>
                            <p>Sent to students when they submit a new project</p>
                        </div>
                    </li>
                    <li>
                        <div className="event-icon"><i className="fas fa-check-circle"></i></div>
                        <div className="event-details">
                            <h4>Project Approval</h4>
                            <p>Sent to students when their project is approved</p>
                        </div>
                    </li>
                    <li>
                        <div className="event-icon"><i className="fas fa-times-circle"></i></div>
                        <div className="event-details">
                            <h4>Project Rejection</h4>
                            <p>Sent to students when their project is rejected</p>
                        </div>
                    </li>
                </ul>

                <div className="test-email-section">
                    <h3>Test Email Configuration</h3>
                    <p>Send a test email to verify that the email service is working correctly:</p>
                    <form onSubmit={handleTestEmail} className="test-email-form">
                        <div className="input-group">
                            <input
                                type="email"
                                value={testEmail}
                                onChange={(e) => setTestEmail(e.target.value)}
                                placeholder="Enter email address"
                                required
                            />
                            <button type="submit" disabled={loading}>
                                {loading ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin"></i>
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-paper-plane"></i>
                                        Send Test Email
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                    {emailStatus.message && (
                        <div className={`email-status ${emailStatus.type}`}>
                            <i className={`fas ${emailStatus.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}></i>
                            {emailStatus.message}
                        </div>
                    )}
                </div>
            </div>

            <div className="settings-section">
                <h3>Email Configuration Instructions</h3>
                <div className="config-instructions">
                    <p>To configure email notifications for this application:</p>
                    <ol>
                        <li>Create a <code>.env</code> file in the root directory of the project if it doesn't exist</li>
                        <li>Add the following environment variables to the <code>.env</code> file:
                            <pre>
                                {`EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password`}
                            </pre>
                        </li>
                        <li>If using Gmail, you'll need to create an "App Password" in your Google Account:
                            <ul>
                                <li>Go to your Google Account → Security</li>
                                <li>Under "Signing in to Google," select "App passwords"</li>
                                <li>Generate a new app password for "Mail" and use it as your EMAIL_PASSWORD</li>
                            </ul>
                        </li>
                        <li>Restart the server after updating the environment variables</li>
                    </ol>
                </div>
            </div>
        </div>
    );
};

export default AdminSettings;