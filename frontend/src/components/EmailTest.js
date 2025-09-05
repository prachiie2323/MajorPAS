import React, { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const EmailTest = () => {
    const [testEmail, setTestEmail] = useState('');
    const [status, setStatus] = useState({ message: '', success: null });
    const [loading, setLoading] = useState(false);

    const handleTestEmail = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatus({ message: '', success: null });

        if (!testEmail || !testEmail.includes('@')) {
            setStatus({
                message: 'Please enter a valid email address',
                success: false
            });
            setLoading(false);
            return;
        }

        try {
            const response = await axios.post('http://localhost:5000/test-email', { email: testEmail });
            
            if (response.data.success) {
                setStatus({
                    message: `Test email sent successfully to ${testEmail}. Please check your inbox.`,
                    success: true
                });
            } else {
                setStatus({
                    message: response.data.message || 'Failed to send test email',
                    success: false
                });
            }
        } catch (error) {
            console.error('Error testing email:', error);
            setStatus({
                message: error.response?.data?.message || 'Error testing email configuration',
                success: false
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            maxWidth: '600px',
            margin: '40px auto',
            padding: '30px',
            backgroundColor: 'white',
            borderRadius: '10px',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)'
        }}>
            <div style={{
                marginBottom: '20px',
                borderBottom: '2px solid #f0f0f0',
                paddingBottom: '15px'
            }}>
                <h2 style={{ color: '#0a192f', marginBottom: '10px' }}>Email Functionality Test</h2>
                <p style={{ color: '#616161' }}>Verify that the email notification system is working properly</p>
            </div>

            <div style={{
                backgroundColor: '#f9f9f9',
                padding: '20px',
                borderRadius: '8px',
                marginBottom: '20px',
                borderLeft: '4px solid #64ffda'
            }}>
                <h3 style={{ color: '#0a192f', marginBottom: '15px' }}>Send Test Email</h3>
                <p>Enter your email address to receive a test message:</p>
                
                <form onSubmit={handleTestEmail} style={{ marginTop: '15px' }}>
                    <div style={{ display: 'flex', marginBottom: '15px' }}>
                        <input
                            type="email"
                            value={testEmail}
                            onChange={(e) => setTestEmail(e.target.value)}
                            placeholder="Your email address"
                            required
                            style={{
                                flex: '1',
                                padding: '12px 15px',
                                border: '1px solid #e0e0e0',
                                borderRadius: '4px 0 0 4px',
                                fontSize: '14px'
                            }}
                        />
                        <button 
                            type="submit" 
                            disabled={loading}
                            style={{
                                backgroundColor: '#0a192f',
                                color: 'white',
                                border: 'none',
                                padding: '12px 20px',
                                borderRadius: '0 4px 4px 0',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}
                        >
                            {loading ? 'Sending...' : 'Send Test Email'}
                        </button>
                    </div>
                </form>

                {status.message && (
                    <div style={{
                        padding: '15px',
                        borderRadius: '4px',
                        backgroundColor: status.success ? 'rgba(46, 204, 113, 0.1)' : 'rgba(231, 76, 60, 0.1)',
                        color: status.success ? '#2ecc71' : '#e74c3c',
                        border: `1px solid ${status.success ? 'rgba(46, 204, 113, 0.3)' : 'rgba(231, 76, 60, 0.3)'}`,
                        marginTop: '15px'
                    }}>
                        {status.message}
                    </div>
                )}
            </div>

            <div style={{
                backgroundColor: '#f9f9f9',
                padding: '20px',
                borderRadius: '8px',
                borderLeft: '4px solid #64ffda'
            }}>
                <h3 style={{ color: '#0a192f', marginBottom: '15px' }}>Troubleshooting</h3>
                <p>If the test email doesn't work, check the following:</p>
                <ul style={{ paddingLeft: '20px', marginTop: '10px' }}>
                    <li style={{ marginBottom: '8px' }}>Verify that you've set up the <code style={{ backgroundColor: '#f0f0f0', padding: '2px 5px', borderRadius: '3px' }}>.env</code> file with your email credentials</li>
                    <li style={{ marginBottom: '8px' }}>Make sure you're using an app password if using Gmail</li>
                    <li style={{ marginBottom: '8px' }}>Check server logs for any error messages</li>
                    <li style={{ marginBottom: '8px' }}>Verify that nodemailer is installed properly</li>
                </ul>
            </div>

            <div style={{ marginTop: '20px', textAlign: 'center' }}>
                <Link to="/" style={{ color: '#0a192f', textDecoration: 'none' }}>Back to Home</Link>
            </div>
        </div>
    );
};

export default EmailTest; 