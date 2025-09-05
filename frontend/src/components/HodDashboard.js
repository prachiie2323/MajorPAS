import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHodOverview, getHodProjects, getHodApprovalHistory } from '../api';
import './HodDashboard.css';

const HodDashboard = () => {
    const navigate = useNavigate();
    
    // Check if user is authenticated and has HOD role
    useEffect(() => {
        const token = localStorage.getItem('token');
        const userRole = localStorage.getItem('userRole');
        
        if (!token || userRole !== 'hod') {
            // Redirect to login if not authenticated or not HOD
            navigate('/login', { state: { message: 'Access denied. HOD login required.' } });
            return;
        }
    }, [navigate]);

    const [overview, setOverview] = useState(null);
    const [projects, setProjects] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });
    const [filters, setFilters] = useState({ status: '', type: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showHistoryFor, setShowHistoryFor] = useState(null);
    const [history, setHistory] = useState([]);

    const loadOverview = async () => {
        try {
            const res = await getHodOverview();
            setOverview(res.data.data);
        } catch (e) {
            setError('Failed to load overview');
        }
    };

    const loadProjects = async (page = 1) => {
        setLoading(true);
        setError('');
        try {
            const res = await getHodProjects({ ...filters, page, limit: pagination.limit });
            setProjects(res.data.data || []);
            setPagination(prev => ({ ...prev, page, total: res.data.pagination?.total || 0 }));
        } catch (e) {
            setError('Failed to load projects');
        } finally {
            setLoading(false);
        }
    };

    const openHistory = async (projectId) => {
        setShowHistoryFor(projectId);
        try {
            const res = await getHodApprovalHistory(projectId);
            setHistory(res.data.data || []);
        } catch (e) {
            setHistory([]);
        }
    };

    useEffect(() => {
        loadOverview();
        loadProjects(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        loadProjects(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters]);

    const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));

    const handleLogout = () => {
        localStorage.clear();
        navigate('/');
    };

    return (
        <div className="hod-dashboard">
            <div className="dashboard-container">
                <div className="dashboard-header">
                    <div className="header-left">
                        <h2>HOD Dashboard</h2>
                        <p>
                            Welcome, {localStorage.getItem('facultyName') || 'HOD'}
                        </p>
                    </div>
                    <div className="header-buttons">
                        <button 
                            onClick={() => navigate('/')}
                            className="btn btn-secondary"
                        >
                            Back to Home
                        </button>
                        <button 
                            onClick={handleLogout}
                            className="btn btn-danger"
                        >
                            Logout
                        </button>
                    </div>
                </div>

                {error && <div className="error-message">{error}</div>}

                <section className="kpi-section">
                    <div className="kpi-card pending">
                        <div className="kpi-label">Pending</div>
                        <div className="kpi-value">{overview?.counts?.find(c => c.status === 'pending')?.count || 0}</div>
                    </div>
                    <div className="kpi-card approved">
                        <div className="kpi-label">Approved</div>
                        <div className="kpi-value">{overview?.counts?.find(c => c.status === 'approved')?.count || 0}</div>
                    </div>
                    <div className="kpi-card rejected">
                        <div className="kpi-label">Rejected</div>
                        <div className="kpi-value">{overview?.counts?.find(c => c.status === 'rejected')?.count || 0}</div>
                    </div>
                    <div className="kpi-card assigned">
                        <div className="kpi-label">With Guide Assigned</div>
                        <div className="kpi-value">{overview?.assigned || 0}</div>
                    </div>
                </section>

                <section className="filters-section">
                    <h3>Filters</h3>
                    <div className="filter-controls">
                        <select 
                            className="filter-select"
                            value={filters.status} 
                            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                        >
                            <option value="">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                        <select 
                            className="filter-select"
                            value={filters.type} 
                            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                        >
                            <option value="">All Types</option>
                            <option value="miniproject">Mini Project</option>
                            <option value="majorproject">Major Project</option>
                        </select>
                    </div>
                </section>

                <section className="projects-section">
                    <div className="projects-header">
                        <h3>Projects</h3>
                        <div className="pagination-controls">
                            <button 
                                className="pagination-btn"
                                disabled={pagination.page <= 1 || loading} 
                                onClick={() => loadProjects(pagination.page - 1)}
                            >
                                Prev
                            </button>
                            <span className="pagination-info">{pagination.page} / {totalPages}</span>
                            <button 
                                className="pagination-btn"
                                disabled={pagination.page >= totalPages || loading} 
                                onClick={() => loadProjects(pagination.page + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="projects-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Title</th>
                                    <th>Type</th>
                                    <th>Student</th>
                                    <th>Status</th>
                                    <th>Guide</th>
                                    <th>Last Decision</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {projects.map(p => (
                                    <tr key={p.id}>
                                        <td>{p.id}</td>
                                        <td>{p.title}</td>
                                        <td>{p.project_type}</td>
                                        <td>{p.student_name}</td>
                                        <td>
                                            <span className={`status-badge status-${p.status}`}>
                                                {p.status}
                                            </span>
                                        </td>
                                        <td>{p.faculty_guide_name || '-'}</td>
                                        <td>
                                            {p.last_decision ? `${p.last_decision} by ${p.approver_name || 'N/A'}` : 'N/A'}
                                        </td>
                                        <td>
                                            <button 
                                                className="history-btn"
                                                onClick={() => openHistory(p.id)}
                                            >
                                                History
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {projects.length === 0 && (
                                    <tr>
                                        <td colSpan="8" className="no-projects">No projects</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {showHistoryFor && (
                    <div className="modal-overlay" onClick={() => setShowHistoryFor(null)}>
                        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-header">
                                <h4>Approval History: #{showHistoryFor}</h4>
                                <button className="modal-close" onClick={() => setShowHistoryFor(null)}>Close</button>
                            </div>
                            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                                {history.map(h => (
                                    <div key={h.id} className="history-item">
                                        <div className="history-decision">{h.decision} by {h.approver_name}</div>
                                        <div className="history-timestamp">{new Date(h.decided_at).toLocaleString()}</div>
                                        {h.feedback && <div className="history-feedback">{h.feedback}</div>}
                                    </div>
                                ))}
                                {history.length === 0 && <div className="no-history">No history</div>}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default HodDashboard;


