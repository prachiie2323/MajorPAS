import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import { checkEmail } from '../api';
import './LoginForm.css';

const LoginForm = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState(''); // Added role state to check if faculty
    const [error, setError] = useState('');
    const [userDetails, setUserDetails] = useState(null);
    
    // Check for access denied message from location state
    useEffect(() => {
        if (location.state?.message) {
            setError(location.state.message);
        }
    }, [location.state]);

    // Get return URL and idea ID from location state
    const returnTo = location.state?.returnTo;
    const ideaId = location.state?.ideaId;

    const facultyName = localStorage.getItem("facultyName") || "Faculty";
    const facultyEmail = localStorage.getItem("facultyEmail") || "";

    // Check email to pre-determine if it's likely a faculty account
    const checkUserEmail = async () => {
        try {
            if (!email || !email.includes('@')) return;
            
            const res = await checkEmail(email);
            if (res.data.exists) {
                setRole(res.data.role);
                setUserDetails(res.data.userDetails);
            }
        } catch (err) {
            console.error('Error checking email', err);
        }
    };

    // Validate faculty password format
    const validateFacultyPassword = (password, fullName, email) => {
        // Check for specific coordinator credentials
        if (email === 'kolisir1234@gmail.com' && password === 'kolisir@123') {
            return true;
        }
        
        if (email === 'yewalesir1234@gmail.com' && password === 'yewalesir@123') {
            return true;
        }
        
        // Special exceptions for coordinators (any password)
        const specialFacultyEmails = ['kolisir1234@gmail.com', 'yewalesir1234@gmail.com'];
        if (email && specialFacultyEmails.includes(email.toLowerCase())) {
            return true; // Allow any password for special faculty members
        }
        
        if (!fullName) return false;
        
        // Extract first name
        const firstName = fullName.trim().toLowerCase().split(' ')[0];
        const expectedPassword = `${firstName}sknscoe`;
        
        return password === expectedPassword;
    };

    useEffect(() => {
        // Check if email corresponds to a user when it changes
        if (email) {
            const timeoutId = setTimeout(() => {
                checkUserEmail();
            }, 500);
            return () => clearTimeout(timeoutId);
        }
    }, [email]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        // Special cases for coordinators
        const isKoliSir = email === 'kolisir1234@gmail.com' && password === 'kolisir@123';
        const isYewaleSir = email === 'yewalesir1234@gmail.com' && password === 'yewalesir@123';

        // Skip validation for special credentials
        if (!isKoliSir && !isYewaleSir) {
            // Validate faculty password if user is faculty
            if (role === 'faculty' && userDetails && !validateFacultyPassword(password, userDetails.full_name, email)) {
                setError('Faculty password must be in format: <firstname>sknscoe');
                return;
            }
        }

        try {
            const res = await axios.post('http://localhost:5000/login', {
                email,
                password
            });

            if (res.data.success) {
                const { token, user } = res.data;

                // Save token and user data to localStorage
                localStorage.setItem('token', token);
                localStorage.setItem('studentId', user.id);
                localStorage.setItem('studentName', user.name);
                localStorage.setItem('studentEmail', user.email);
                localStorage.setItem('userRole', user.role);

                if (user.role === 'faculty' || user.role === 'hod') {
                    localStorage.setItem('facultyName', user.name);
                    localStorage.setItem('facultyEmail', user.email);
                    localStorage.setItem('facultyId', user.id);
                }

                // If there's a return URL and the user is a student, navigate to it
                if (returnTo && user.role === 'student') {
                    navigate(returnTo, { state: { ideaId } });
                } else {
                    // Otherwise, redirect based on role
                    if (user.role === 'student') {
                        navigate('/studentdashboard');
                    } else if (user.role === 'hod') {
                        navigate('/hod');
                    } else if (user.role === 'faculty') {
                        if (email === 'kolisir1234@gmail.com') {
                            navigate('/miniprojectfacultydashboard');
                        } else if (email === 'yewalesir1234@gmail.com') {
                            navigate('/majorprojectfacultydashboard');
                        } else {
                            navigate('/allfacultydashboard');
                        }
                    }
                }
            } else {
                setError('Invalid email or password. Please try again.');
            }
        } catch (err) {
            console.error('Login failed:', err);
            setError('Invalid email or password. Please try again.');
        }
    };

    // Get faculty name hint if available (removed as requested)
    const getFacultyPasswordHint = () => {
        return null;
    };

    return (
        <div className="login-container">
            <h2>Login</h2>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            <form onSubmit={handleLogin}>
                <div>
                    <label>Email:</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>
                <div>
                    <label>Password:</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
                <button type="submit">Login</button>
            </form>
        </div>
    );
};

export default LoginForm;

