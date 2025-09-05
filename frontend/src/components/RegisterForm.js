import React, { useState } from 'react';
import { registerUser } from '../api';
import './RegisterForm.css'

const RegisterForm = () => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('student');
    const [enrollmentNumber, setEnrollmentNumber] = useState('');
    const [error, setError] = useState('');

    // Validate email format
    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    // Validate password (minimum length of 6 characters)
    const validatePassword = (password) => {
        return password.length >= 6;
    };

    // Validate faculty password format (must be <firstname>sknscoe in lowercase)
    // Special exceptions for Koli sir and Yewale sir - they can use any password
    const validateFacultyPassword = (password, fullName, email) => {
        // Special exceptions for coordinators
        const specialFacultyEmails = ['kolisir1234@gmail.com', 'yewalesir1234@gmail.com'];
        if (email && specialFacultyEmails.includes(email.toLowerCase())) {
            return true; // Allow any password for special faculty members
        }
        
        if (!fullName) return false;
        
        // Extract first name (assuming it's the first word in fullName)
        const firstName = fullName.trim().toLowerCase().split(' ')[0];
        const expectedPassword = `${firstName}sknscoe`;
        
        return password === expectedPassword;
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError(''); // Clear previous errors
    
        // Validation checks
        if (!fullName || !email || !password) {
            setError('All fields are required.');
            return;
        }
    
        if (!validateEmail(email)) {
            setError('Please enter a valid email address.');
            return;
        }
    
        if (!validatePassword(password)) {
            setError('Password must be at least 6 characters long.');
            return;
        }
    
        if (role === 'student' && !enrollmentNumber) {
            setError('Enrollment number is required for students.');
            return;
        }

        // Faculty password format validation
        if (role === 'faculty' && !validateFacultyPassword(password, fullName, email)) {
            setError('Faculty password must be in format: <firstname>sknscoe (lowercase)');
            return;
        }
    
        try {
            const userData = { 
                full_name: fullName, 
                email, 
                password, 
                role, 
                enrollment_number: role === 'student' ? enrollmentNumber : null
            };
            
            const response = await registerUser(userData);
            
            if (response.data.success) {
                // Store user data in localStorage
                localStorage.setItem('studentName', fullName);
                localStorage.setItem('studentEmail', email);
                if (role === 'student') {
                    localStorage.setItem('studentId', response.data.userId);
                }
                
                alert('Registration successful! Please login.');
                window.location.href = '/login';
            } else {
                setError(response.data.message || 'Registration failed. Please try again.');
            }
        } catch (error) {
            console.error('Registration failed', error.response?.data);
            setError(error.response?.data?.message || 'Registration failed. Please try again.');
        }
    };
    

    // Display password format hint for faculty (removed as requested)
    const renderPasswordHint = () => {
        return null;
    };

    return (
        <div className="register-container">
            <h2>Register</h2>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            <form onSubmit={handleRegister}>
                <input
                    type="text"
                    placeholder="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                />
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <div className="password-field">
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                </select>
                {role === 'student' && (
                    <input
                        type="text"
                        placeholder="Enrollment Number"
                        value={enrollmentNumber}
                        onChange={(e) => setEnrollmentNumber(e.target.value)}
                        required
                    />
                )}
                <button type="submit">Register</button>
            </form>
        </div>
    );
};

export default RegisterForm;
