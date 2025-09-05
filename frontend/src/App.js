import React from 'react';
import { Routes, Route } from 'react-router-dom';

import Home from './Home';
import RegisterForm from './components/RegisterForm';
import LoginForm from './components/LoginForm';
import StudentDashboard from './components/StudentDashboard';
import AllFacultyDashboard from './components/AllFacultyDashboard';
import MiniProjectFacultyDashboard from './components/MiniProjectFacultyDashboard';
import MajorProjectFacultyDashboard from './components/MajorProjectFacultyDashboard';
import FacultyIdeasPage from './components/FacultyIdeasPage';
import AdminSettings from './components/AdminSettings';
import EmailTest from './components/EmailTest';
import SchedulePage from './components/SchedulePage';
import HodDashboard from './components/HodDashboard';
import Assessment from './components/Assessment';

const App = () => {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register" element={<RegisterForm />} />
            <Route path="/login" element={<LoginForm />} />
            <Route path="/studentdashboard" element={<StudentDashboard />} />
            <Route path="/allfacultydashboard" element={<AllFacultyDashboard />} />
            <Route path="/miniprojectfacultydashboard" element={<MiniProjectFacultyDashboard />} />
            <Route path="/majorprojectfacultydashboard" element={<MajorProjectFacultyDashboard />} />
            <Route path="/faculty-ideas" element={<FacultyIdeasPage />} />
            <Route path="/admin-settings" element={<AdminSettings />} />
            <Route path="/email-test" element={<EmailTest />} />
            <Route path="/schedules" element={<SchedulePage />} />
            <Route path="/hod" element={<HodDashboard />} />
            <Route path="/assessment" element={<Assessment />} />
        </Routes>
    );
};

export default App;
