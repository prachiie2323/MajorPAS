import axios from 'axios';

const API_URL = 'http://localhost:5000';

export const registerUser = (userData) => axios.post(`${API_URL}/register`, userData);
export const loginUser = (loginData) => axios.post(`${API_URL}/login`, loginData);
export const checkEmail = (email) => axios.post(`${API_URL}/check-email`, { email });

// HOD APIs
const authHeaders = () => ({
    headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
    }
});

export const getHodOverview = () => axios.get(`${API_URL}/api/hod/overview`, authHeaders());
export const getHodProjects = (params = {}) => axios.get(`${API_URL}/api/hod/projects`, { ...authHeaders(), params });
export const getHodApprovalHistory = (projectId) => axios.get(`${API_URL}/api/hod/approvals/${projectId}`, authHeaders());