import React, { useEffect, useState } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import './MiniProjectFacultyDashboard.css';

const MiniProjectFacultyDashboard = () => {
    const [projects, setProjects] = useState([]);
    const [filteredProjects, setFilteredProjects] = useState([]);
    const [assignedProjects, setAssignedProjects] = useState([]);
    const [showAssignedProjects, setShowAssignedProjects] = useState(false);
    const [error, setError] = useState('');
    const [popupMessage, setPopupMessage] = useState('');
    const [showPopup, setShowPopup] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [feedback, setFeedback] = useState('');
    const [showFeedbackModal, setShowFeedbackModal] = useState(false);
    const [actionType, setActionType] = useState('');
    const [loading, setLoading] = useState(false);
    const [filterType, setFilterType] = useState('all');
    const [role, setRole] = useState('student');
    const [showScheduleModal, setShowScheduleModal] = useState(false);
    const [scheduleData, setScheduleData] = useState({
        title: '',
        date: '',
        startTime: '',
        endTime: '',
        description: '',
        type: 'miniproject'
    });
    const [facultyMembers, setFacultyMembers] = useState([]);
    const [selectedFacultyGuide, setSelectedFacultyGuide] = useState('');
    const [showFacultyGuideModal, setShowFacultyGuideModal] = useState(false);
    const [hasViewedAssigned, setHasViewedAssigned] = useState(() => {
        // Initialize from localStorage
        return localStorage.getItem('hasViewedAssigned') === 'true';
    });

    const facultyId = localStorage.getItem("facultyId");
    const facultyName = localStorage.getItem("facultyName") || "Faculty";
    const facultyEmail = localStorage.getItem("facultyEmail") || "";

    useEffect(() => {
        fetchProjects();
        fetchFacultyMembers();
        fetchAssignedProjects();
    }, []);

    const fetchProjects = () => {
        setLoading(true);
        axios.get('http://localhost:5000/projects/miniproject')
            .then(response => {
                const allProjects = response.data;
                setProjects(allProjects);
                // Set initial filtered projects based on filterType
                if (filterType === 'approved') {
                    // Show all approved projects (both assigned and unassigned)
                    setFilteredProjects(allProjects.filter(p => p.status === 'approved'));
                } else if (filterType === 'rejected') {
                    setFilteredProjects(allProjects.filter(p => p.status === 'rejected'));
                } else if (filterType === 'assigned') {
                    setFilteredProjects(allProjects.filter(p => p.status === 'approved' && p.faculty_guide_id));
                } else if (filterType === 'my-assigned') {
                    setFilteredProjects(assignedProjects);
                } else {
                    // For pending filter, show only pending projects
                    setFilteredProjects(allProjects.filter(p => p.status === 'pending'));
                }
                setLoading(false);
            })
            .catch(error => {
                console.error('Error fetching mini projects:', error);
                setError('Failed to fetch mini projects.');
                setLoading(false);
            });
    };

    const fetchFacultyMembers = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.error('No token found');
                setError('Authentication required');
                setPopupMessage('Session expired. Please login again.');
                setShowPopup(true);
                setTimeout(() => {
                    localStorage.clear();
                    window.location.href = '/login';
                }, 1200);
                return;
            }

            const response = await axios.get('http://localhost:5000/api/faculty', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.data.success) {
                setFacultyMembers(response.data.data);
            } else {
                setError('Failed to fetch faculty members');
            }
        } catch (error) {
            console.error('Error fetching faculty members:', error);
            if (error.response) {
                console.error('Response data:', error.response.data);
                console.error('Response status:', error.response.status);
                if (error.response.status === 401) {
                    setPopupMessage('Authentication failed. Redirecting to login...');
                    setShowPopup(true);
                    setTimeout(() => {
                        localStorage.clear();
                        window.location.href = '/login';
                    }, 1200);
                    return;
                }
            }
            setError('Failed to fetch faculty members');
        }
    };

    const fetchAssignedProjects = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.error('No token found for fetching assigned projects');
                setPopupMessage('Session expired. Please login again.');
                setShowPopup(true);
                setTimeout(() => {
                    localStorage.clear();
                    window.location.href = '/login';
                }, 1200);
                return;
            }
            if (!facultyId) {
                console.error('No facultyId found in localStorage');
                return;
            }

            const response = await axios.get(
                `http://localhost:5000/faculty-projects/${facultyId}?type=miniproject`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            if (response.data.success) {
                setAssignedProjects(response.data.data || []);
            } else {
                console.error('Failed to fetch assigned projects:', response.data.message);
                // Don't set error for assigned projects as it's not critical
            }
        } catch (err) {
            console.error('Error fetching assigned projects:', err);
            if (err.response?.status === 401) {
                setPopupMessage('Authentication failed. Redirecting to login...');
                setShowPopup(true);
                setTimeout(() => {
                    localStorage.clear();
                    window.location.href = '/login';
                }, 1200);
                return;
            }
            // Don't set error for assigned projects as it's not critical
            // Just log the error and continue
        }
    };

    const handleFilter = (type) => {
        setFilterType(type);
        if (type === 'approved') {
            // Show all approved projects (both assigned and unassigned)
            setFilteredProjects(projects.filter(p => p.status === 'approved'));
        } else if (type === 'rejected') {
            setFilteredProjects(projects.filter(p => p.status === 'rejected'));
        } else if (type === 'assigned') {
            // Show only approved projects that are assigned to any faculty guide
            setFilteredProjects(projects.filter(p => p.status === 'approved' && p.faculty_guide_id));
        } else if (type === 'my-assigned') {
            // Filter projects assigned to the current faculty member
            setFilteredProjects(assignedProjects);
            // Mark assigned projects as viewed and save to localStorage
            setHasViewedAssigned(true);
            localStorage.setItem('hasViewedAssigned', 'true');
        } else {
            // For pending filter, show only pending projects
            setFilteredProjects(projects.filter(p => p.status === 'pending'));
        }
    };

    // Add useEffect to reset viewed status when new projects are assigned
    useEffect(() => {
        if (assignedProjects.length > 0) {
            // If there are new assigned projects, reset the viewed status
            setHasViewedAssigned(false);
            localStorage.setItem('hasViewedAssigned', 'false');
        }
    }, [assignedProjects.length]);

    const handleFeedbackClick = (project, type) => {
        setSelectedProject(project);
        setActionType(type);
        setShowFeedbackModal(true);
    };

    const handleFeedbackSubmit = () => {
        if (!feedback) {
            setPopupMessage('Feedback is required to approve or reject.');
            setShowPopup(true);
            return;
        }

        setLoading(true);
        const token = localStorage.getItem('token');
        if (!token) {
            setError('Authentication required. Please login again.');
            setLoading(false);
            return;
        }

        axios.post(`http://localhost:5000/projects/${actionType}/${selectedProject.id}`, 
            { feedback },
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        )
            .then(() => {
                setPopupMessage(`${actionType === 'approve' ? 'Approved' : 'Rejected'} successfully.`);
                setShowPopup(true);
                setShowFeedbackModal(false);
                setFeedback('');
                fetchProjects();  // Refresh list
            })
            .catch(err => {
                console.error('Error submitting feedback:', err);
                if (err.response?.status === 401) {
                    setError('Authentication failed. Please login again.');
                } else {
                    setError('Failed to submit feedback. Please try again.');
                }
            })
            .finally(() => setLoading(false));
    };

    // Handle schedule input changes
    const handleScheduleInputChange = (e) => {
        const { name, value } = e.target;
        setScheduleData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Submit schedule form
    const handleScheduleSubmit = async () => {
        if (!scheduleData.title || !scheduleData.date || !scheduleData.startTime || !scheduleData.endTime) {
            setPopupMessage('Please fill in all required fields for the schedule.');
            setShowPopup(true);
            return;
        }

        try {
            setLoading(true);
            const response = await axios.post('http://localhost:5000/create-schedule', scheduleData);
            
            if (response.data.success) {
                setPopupMessage('Schedule created successfully!');
                setShowPopup(true);
                setShowScheduleModal(false);
                // Reset form
                setScheduleData({
                    title: '',
                    date: '',
                    startTime: '',
                    endTime: '',
                    description: '',
                    type: 'miniproject'
                });
            } else {
                setError(response.data.message || 'Failed to create schedule.');
            }
        } catch (err) {
            console.error('Error creating schedule:', err);
            setError('Error creating schedule. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleAssignGuide = async (projectId) => {
        if (!selectedFacultyGuide) {
            setPopupMessage('Please select a faculty guide');
            setShowPopup(true);
            return;
        }

        try {
            setLoading(true);
            const response = await axios.post(
                `http://localhost:5000/api/projects/${projectId}/assign-guide`,
                { facultyId: selectedFacultyGuide },
                {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                }
            );

            if (response.data.success) {
                setPopupMessage('Faculty guide assigned successfully');
                setShowPopup(true);
                setShowFacultyGuideModal(false);
                setSelectedFacultyGuide('');
                // Refresh both projects and assigned projects
                await Promise.all([fetchProjects(), fetchAssignedProjects()]);
            }
        } catch (error) {
            console.error('Error assigning faculty guide:', error);
            setError('Failed to assign faculty guide');
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (projectId, projectType, files) => {
        try {
            const formData = new FormData();
            formData.append('projectId', projectId);
            formData.append('projectType', projectType);
            
            if (files.pptFile) formData.append('pptFile', files.pptFile);
            if (files.synopsisFile) formData.append('synopsisFile', files.synopsisFile);
            if (files.reportFile) formData.append('reportFile', files.reportFile);
            if (files.sourceCodeFile) formData.append('sourceCodeFile', files.sourceCodeFile);
            if (files.videoFile) formData.append('videoFile', files.videoFile);

            const response = await axios.post('http://localhost:5000/api/upload-files', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.status === 200) {
                setPopupMessage('Files uploaded successfully');
                setShowPopup(true);
            }
        } catch (error) {
            console.error('Error uploading files:', error);
            setError('Failed to upload files');
        }
    };

    useEffect(() => {
        if (showPopup) {
            const timer = setTimeout(() => setShowPopup(false), 3000);
            return () => clearTimeout(timer);
        }
    }, [showPopup]);

    const getStatusCount = (status) => {
        return filteredProjects.filter(project => project.status === status).length;
    };

    const getTotalCount = () => {
        return filteredProjects.length;
    };

    const downloadExcel = () => {
        if (filteredProjects.length === 0) {
            setPopupMessage('No projects to download');
            setShowPopup(true);
            return;
        }

        // Prepare data for Excel
        const excelData = filteredProjects.map(project => ({
            'Project ID': project.id,
            'Project Title': project.title,
            'Student Name': project.student_name,
            'Enrollment Number': project.enrollment_number,
            'Student Email': project.student_email,
            'Domain': project.domain,
            'Technology': project.technology,
            'Abstract': project.abstraction,
            'Status': project.status,
            'Faculty Guide': project.faculty_guide_id ? 
                (facultyMembers.find(f => f.id === project.faculty_guide_id)?.full_name || '') : 
                'Not assigned',
            'Feedback': project.feedback || '',
            'Start Date': project.start_date || '',
            'Expected Completion': project.expected_completion || ''
        }));

        // Create workbook and worksheet
        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(excelData);

        // Set column widths
        const columnWidths = [
            { wch: 10 }, // Project ID
            { wch: 30 }, // Project Title
            { wch: 20 }, // Student Name
            { wch: 18 }, // Enrollment Number
            { wch: 25 }, // Student Email
            { wch: 16 }, // Domain
            { wch: 18 }, // Technology
            { wch: 50 }, // Abstract
            { wch: 12 }, // Status
            { wch: 22 }, // Faculty Guide
            { wch: 28 }, // Feedback
            { wch: 16 }, // Start Date
            { wch: 18 }  // Expected Completion
        ];
        worksheet['!cols'] = columnWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(workbook, worksheet, `${filterType.charAt(0).toUpperCase() + filterType.slice(1)} Projects`);

        // Generate filename
        const fileName = `Mini_Projects_${filterType}_${new Date().toISOString().split('T')[0]}.xlsx`;

        // Save file
        XLSX.writeFile(workbook, fileName);
        
        setPopupMessage('Excel file downloaded successfully!');
        setShowPopup(true);
    };

    return (
        <div className="faculty-dashboard">
            <header className="dashboard-header">
                <div className="header-content">
                    <div className="header-left">
                        <h1>Mini Project Faculty Dashboard</h1>
                        <div className="faculty-info">
                            <span><i className="fas fa-user"></i> {facultyName}</span>
                            <span><i className="fas fa-envelope"></i> {facultyEmail}</span>
                        </div>
                    </div>
                </div>
            </header>

            <div className="dashboard-tabs">
                <button 
                    className={`tab-button ${filterType === 'all' ? 'active' : ''}`}
                    onClick={() => handleFilter('all')}
                >
                    <i className="fas fa-clock"></i> Pending Projects
                </button>
                <button 
                    className={`tab-button ${filterType === 'approved' ? 'active' : ''}`}
                    onClick={() => handleFilter('approved')}
                >
                    <i className="fas fa-check-circle"></i> Approved Projects
                    {projects.filter(p => p.status === 'approved').length > 0 && (
                        <span className="notification-badge">{projects.filter(p => p.status === 'approved').length}</span>
                    )}
                </button>
                <button 
                    className={`tab-button ${filterType === 'rejected' ? 'active' : ''}`}
                    onClick={() => handleFilter('rejected')}
                >
                    <i className="fas fa-times-circle"></i> Rejected Projects
                    {projects.filter(p => p.status === 'rejected').length > 0 && (
                        <span className="notification-badge">{projects.filter(p => p.status === 'rejected').length}</span>
                    )}
                </button>
                <button 
                    className={`tab-button ${filterType === 'assigned' ? 'active' : ''}`}
                    onClick={() => handleFilter('assigned')}
                >
                    <i className="fas fa-tasks"></i> Assigned Projects
                    {projects.filter(p => p.status === 'approved' && p.faculty_guide_id).length > 0 && (
                        <span className="notification-badge">{projects.filter(p => p.status === 'approved' && p.faculty_guide_id).length}</span>
                    )}
                </button>
                <button 
                    className={`tab-button ${filterType === 'my-assigned' ? 'active' : ''}`}
                    onClick={() => handleFilter('my-assigned')}
                >
                    <i className="fas fa-user-check"></i> My Assigned Projects
                    {assignedProjects.length > 0 && !hasViewedAssigned && (
                        <span className="notification-badge">{assignedProjects.length}</span>
                    )}
                </button>
            </div>

            {error && <p className="error-message">{error}</p>}
            {loading && <p>Loading projects...</p>}

            {showPopup && (
                <div className="popup-message">
                    {popupMessage}
                </div>
            )}

            {/* Projects Section */}
            <div className="projects-section">
                {filteredProjects.length === 0 ? (
                    <p className="no-projects-message">No projects found for selected filter.</p>
                ) : (
                    <>
                        <div className="section-header">
                            <h3>Projects ({filteredProjects.length})</h3>
                            <button 
                                className="download-btn"
                                onClick={downloadExcel}
                                title="Download as Excel"
                            >
                                <i className="fas fa-download"></i> Download Records
                            </button>
                        </div>
                    <div className="projects-table-container">
                        <table className="projects-table">
                            <thead>
                                <tr>
                                    <th>Project Title</th>
                                    <th>Student Name</th>
                                    <th>Enrollment</th>
                                    <th>Email</th>
                                    <th>Domain</th>
                                    <th>Technology</th>
                                    <th>Status</th>
                                    <th>Faculty Guide</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProjects.map(project => (
                                    <tr key={project.id} className="project-row">
                                        <td>
                                            <div className="project-title-cell">
                                                <strong>{project.title}</strong>
                                                <div className="project-description">
                                                    {project.description}
                                                </div>
                                            </div>
                                        </td>
                                        <td>{project.student_name}</td>
                                        <td>{project.enrollment_number}</td>
                                        <td>{project.student_email || ''}</td>
                                        <td>{project.domain || ''}</td>
                                        <td>{project.technology || ''}</td>
                                        <td>
                                            <span className={`status-badge ${project.status}`}>
                                                {project.status}
                                            </span>
                                        </td>
                                        <td>
                                            {project.faculty_guide_id ? (
                                                <div>
                                                    {facultyMembers.find(f => f.id === project.faculty_guide_id)?.full_name || 'Loading...'}
                                                    {project.faculty_guide_id === facultyId && (
                                                        <span className="assigned-to-me-badge">(You)</span>
                                                    )}
                                                </div>
                                            ) : (
                                                'Not assigned'
                                            )}
                                        </td>
                                        <td>
                                            <div className="project-actions">
                                                {project.status === 'approved' && !project.faculty_guide_id && (
                                                    <button 
                                                        className="assign-guide-btn"
                                                        onClick={() => {
                                                            setSelectedProject(project);
                                                            setShowFacultyGuideModal(true);
                                                        }}
                                                    >
                                                        Assign Guide
                                                    </button>
                                                )}
                                                {project.status === 'pending' && (
                                                    <>
                                                        <button 
                                                            className="approve-btn"
                                                            onClick={() => handleFeedbackClick(project, 'approve')}
                                                        >
                                                            Approve
                                                        </button>
                                                        <button 
                                                            className="reject-btn"
                                                            onClick={() => handleFeedbackClick(project, 'reject')}
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                                {project.faculty_guide_id === facultyId && (
                                                    <button 
                                                        className="send-message-btn"
                                                        onClick={() => {
                                                            // TODO: Implement message sending functionality
                                                            console.log('Send message to student:', project.student_email);
                                                        }}
                                                    >
                                                        <i className="fas fa-envelope"></i> Message
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </>
                )}
            </div>

            {/* Schedule Creation Modal */}
            {showScheduleModal && (
                <div className="schedule-modal-overlay">
                    <div className="schedule-modal">
                        <h4>Create New Schedule</h4>
                        <div className="schedule-form">
                            <div className="form-group">
                                <label>Event Title*</label>
                                <select 
                                    name="title" 
                                    value={scheduleData.title} 
                                    onChange={handleScheduleInputChange}
                                    required
                                >
                                    <option value="">Select Event Type</option>
                                    <option value="Synopsis Presentation">Synopsis Presentation</option>
                                    <option value="PPT Presentation">PPT Presentation</option>
                                    <option value="Phase 1 Evaluation">Phase 1 Evaluation</option>
                                    <option value="Phase 2 Evaluation">Phase 2 Evaluation</option>
                                    <option value="Report Submission">Report Submission</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Date*</label>
                                <input 
                                    type="date" 
                                    name="date" 
                                    value={scheduleData.date}
                                    onChange={handleScheduleInputChange}
                                    required
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group half">
                                    <label>Start Time*</label>
                                    <input 
                                        type="time" 
                                        name="startTime" 
                                        value={scheduleData.startTime}
                                        onChange={handleScheduleInputChange}
                                        required
                                    />
                                </div>
                                <div className="form-group half">
                                    <label>End Time*</label>
                                    <input 
                                        type="time" 
                                        name="endTime" 
                                        value={scheduleData.endTime}
                                        onChange={handleScheduleInputChange}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={scheduleData.description}
                                    onChange={handleScheduleInputChange}
                                    placeholder="Add event details and instructions..."
                                    rows="4"
                                ></textarea>
                            </div>
                        </div>
                        <div className="modal-actions">
                            <button 
                                onClick={handleScheduleSubmit} 
                                disabled={loading}
                            >
                                {loading ? 'Creating...' : 'Create Schedule'}
                            </button>
                            <button
                                onClick={() => setShowScheduleModal(false)}
                                className="cancel-btn"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showFeedbackModal && selectedProject && (
                <div className="feedback-modal-overlay">
                    <div className="feedback-modal">
                        <h4>{actionType === 'approve' ? 'Approve' : 'Reject'} Project</h4>
                        <p><strong>Title:</strong> {selectedProject.title}</p>
                        <textarea
                            placeholder="Enter feedback..."
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                        />
                        <div className="modal-actions">
                            <button onClick={handleFeedbackSubmit} disabled={loading}>Submit</button>
                            <button
                                onClick={() => {
                                    setShowFeedbackModal(false);
                                    setFeedback('');
                                }}
                                style={{ marginLeft: '10px' }}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Faculty Guide Assignment Modal */}
            {showFacultyGuideModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Assign Faculty Guide</h3>
                        <div className="form-group">
                            <label>Select Faculty Guide:</label>
                            <select
                                value={selectedFacultyGuide}
                                onChange={(e) => setSelectedFacultyGuide(e.target.value)}
                                className="faculty-guide-select"
                            >
                                <option value="">Select a faculty guide</option>
                                {facultyMembers.map(faculty => (
                                    <option key={faculty.id} value={faculty.id}>
                                        {faculty.full_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="modal-actions">
                            <button 
                                className="assign-btn"
                                onClick={() => handleAssignGuide(selectedProject.id)}
                                disabled={!selectedFacultyGuide}
                            >
                                Assign Guide
                            </button>
                            <button 
                                className="cancel-btn"
                                onClick={() => {
                                    setShowFacultyGuideModal(false);
                                    setSelectedFacultyGuide('');
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MiniProjectFacultyDashboard;
