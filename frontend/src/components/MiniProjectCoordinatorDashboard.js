import React, { useState, useEffect } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import './MiniProjectCoordinatorDashboard.css';

const MiniProjectCoordinatorDashboard = () => {
    // State for different sections
    const [activeSection, setActiveSection] = useState('pending');
    const [projects, setProjects] = useState([]);
    const [facultyIdeas, setFacultyIdeas] = useState([]);
    const [facultyMembers, setFacultyMembers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [assignedProjectsCount, setAssignedProjectsCount] = useState(0);

    // State for modals
    const [showFeedbackModal, setShowFeedbackModal] = useState(false);
    const [showAssignGuideModal, setShowAssignGuideModal] = useState(false);
    const [showProjectDetailsModal, setShowProjectDetailsModal] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);
    const [feedback, setFeedback] = useState('');
    const [selectedFacultyGuide, setSelectedFacultyGuide] = useState('');

    // Get coordinator info from localStorage
    const coordinatorName = localStorage.getItem("facultyName") || "Coordinator";
    const coordinatorEmail = localStorage.getItem("facultyEmail") || "";

    useEffect(() => {
        fetchProjects();
        fetchFacultyMembers();
        fetchFacultyIdeas();
    }, []);

    const fetchProjects = async () => {
        try {
            setLoading(true);
            console.log('Fetching projects...');
            const response = await axios.get('http://localhost:5000/projects/miniproject');
            console.log('Projects response:', response.data);
            const projectsData = response.data;
            setProjects(projectsData);
            // Calculate assigned projects count
            const assignedCount = projectsData.filter(p => p.status === 'approved' && p.faculty_guide_id).length;
            console.log('Assigned projects count:', assignedCount);
            setAssignedProjectsCount(assignedCount);
            setError('');
        } catch (err) {
            console.error('Error fetching projects:', err);
            setError('Failed to fetch projects. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const fetchFacultyMembers = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:5000/api/faculty', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data.success) {
                setFacultyMembers(response.data.data);
            }
        } catch (err) {
            console.error('Error fetching faculty members:', err);
        }
    };

    const fetchFacultyIdeas = async () => {
        try {
            const response = await axios.get('http://localhost:5000/api/ideas');
            setFacultyIdeas(response.data.data || []);
        } catch (err) {
            console.error('Error fetching faculty ideas:', err);
        }
    };

    const handleApprove = async (projectId) => {
        try {
            console.log('Approving project:', projectId);
            const response = await axios.post(`http://localhost:5000/projects/approve/${projectId}`, {
                feedback: 'Project approved'
            });
            console.log('Approve response:', response.data);
            if (response.data.success) {
                setSuccessMessage('Project approved successfully!');
                fetchProjects();
            }
        } catch (err) {
            console.error('Error approving project:', err);
            setError('Failed to approve project. Please try again.');
        }
    };

    const handleReject = async (projectId) => {
        try {
            console.log('Rejecting project:', projectId);
            const response = await axios.post(`http://localhost:5000/projects/reject/${projectId}`, {
                feedback
            });
            console.log('Reject response:', response.data);
            if (response.data.success) {
                setSuccessMessage('Project rejected successfully!');
                setShowFeedbackModal(false);
                fetchProjects();
            }
        } catch (err) {
            console.error('Error rejecting project:', err);
            setError('Failed to reject project. Please try again.');
        }
    };

    const handleAssignGuide = async () => {
        if (!selectedProject || !selectedFacultyGuide) return;

        try {
            console.log('Assigning guide:', { projectId: selectedProject.id, facultyId: selectedFacultyGuide });
            const response = await axios.post(`http://localhost:5000/api/projects/${selectedProject.id}/assign-guide`, {
                facultyId: selectedFacultyGuide
            });
            console.log('Assign guide response:', response.data);
            if (response.data.success) {
                setSuccessMessage('Faculty guide assigned successfully!');
                setShowAssignGuideModal(false);
                fetchProjects();
            }
        } catch (err) {
            console.error('Error assigning guide:', err);
            setError('Failed to assign faculty guide. Please try again.');
        }
    };

    const getFilteredProjects = () => {
        console.log('Current active section:', activeSection);
        console.log('Total projects:', projects.length);
        
        let filteredProjects = [];
        
        switch (activeSection) {
            case 'pending':
                filteredProjects = projects.filter(p => p.status === 'pending');
                break;
            case 'approved':
                filteredProjects = projects.filter(p => p.status === 'approved' && !p.faculty_guide_id);
                break;
            case 'rejected':
                filteredProjects = projects.filter(p => p.status === 'rejected');
                break;
            case 'assigned':
                filteredProjects = projects.filter(p => p.status === 'approved' && p.faculty_guide_id);
                break;
            default:
                filteredProjects = [];
        }
        
        console.log('Filtered projects for section', activeSection, ':', filteredProjects.length);
        return filteredProjects;
    };

    const downloadExcel = () => {
        const filteredProjects = getFilteredProjects();
        
        if (filteredProjects.length === 0) {
            alert('No projects to download');
            return;
        }

        // Prepare data for Excel
        const excelData = filteredProjects.map(project => ({
            'Project ID': project.id,
            'Project Title': project.title,
            'Student Name': project.student_name,
            'Student Email': project.student_email,
            'Enrollment Number': project.enrollment_number,
            'Domain': project.domain,
            'Technology': project.technology,
            'Group Members': project.group_members,
            'Project Abstract': project.abstraction,
            'Status': project.status,
            'Faculty Guide': project.faculty_guide_name || 'Not assigned',
            'Faculty Guide Email': project.faculty_guide_email || '',
            'Feedback': project.feedback || '',
            'Submission Date': project.submission_date || project.created_at || '',
            'Last Updated': project.updated_at || ''
        }));

        // Create workbook and worksheet
        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(excelData);

        // Set column widths
        const columnWidths = [
            { wch: 10 }, // Project ID
            { wch: 30 }, // Project Title
            { wch: 20 }, // Student Name
            { wch: 25 }, // Student Email
            { wch: 18 }, // Enrollment Number
            { wch: 16 }, // Domain
            { wch: 18 }, // Technology
            { wch: 24 }, // Group Members
            { wch: 50 }, // Project Abstract
            { wch: 12 }, // Status
            { wch: 22 }, // Faculty Guide
            { wch: 26 }, // Faculty Guide Email
            { wch: 28 }, // Feedback
            { wch: 16 }, // Submission Date
            { wch: 16 }  // Last Updated
        ];
        worksheet['!cols'] = columnWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(workbook, worksheet, `${activeSection.charAt(0).toUpperCase() + activeSection.slice(1)} Projects`);

        // Generate filename
        const fileName = `Mini_Projects_${activeSection}_${new Date().toISOString().split('T')[0]}.xlsx`;

        // Save file
        XLSX.writeFile(workbook, fileName);
    };

    return (
        <div className="coordinator-dashboard">
            {/* Header Section */}
            <header className="dashboard-header">
                <div className="header-content">
                    <div className="header-left">
                        <h1>Mini Project Coordinator Dashboard</h1>
                        <div className="coordinator-info">
                            <span><i className="fas fa-user"></i> {coordinatorName}</span>
                            <span><i className="fas fa-envelope"></i> {coordinatorEmail}</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Navigation Tabs */}
            <div className="dashboard-tabs">
                <button 
                    className={`tab-button ${activeSection === 'pending' ? 'active' : ''}`}
                    onClick={() => setActiveSection('pending')}
                >
                    <i className="fas fa-clock"></i> Pending Projects
                </button>
                <button 
                    className={`tab-button ${activeSection === 'approved' ? 'active' : ''}`}
                    onClick={() => setActiveSection('approved')}
                >
                    <i className="fas fa-check-circle"></i> Approved Projects
                </button>
                <button 
                    className={`tab-button ${activeSection === 'rejected' ? 'active' : ''}`}
                    onClick={() => setActiveSection('rejected')}
                >
                    <i className="fas fa-times-circle"></i> Rejected Projects
                </button>
                <button 
                    className={`tab-button ${activeSection === 'assigned' ? 'active' : ''}`}
                    onClick={() => setActiveSection('assigned')}
                >
                    <i className="fas fa-tasks"></i> Assigned Projects
                    {assignedProjectsCount > 0 && (
                        <span className="notification-badge">{assignedProjectsCount}</span>
                    )}
                </button>
                <button 
                    className={`tab-button ${activeSection === 'faculty-ideas' ? 'active' : ''}`}
                    onClick={() => setActiveSection('faculty-ideas')}
                >
                    <i className="fas fa-lightbulb"></i> Faculty Ideas
                </button>
                <button 
                    className={`tab-button ${activeSection === 'assign-guide' ? 'active' : ''}`}
                    onClick={() => setActiveSection('assign-guide')}
                >
                    <i className="fas fa-user-plus"></i> Assign Guide
                </button>
            </div>

            {/* Main Content Area */}
            <div className="dashboard-content">
                {error && <div className="error-message">{error}</div>}
                {successMessage && <div className="success-message">{successMessage}</div>}
                
                {loading ? (
                    <div className="loading-spinner">
                        <i className="fas fa-spinner fa-spin"></i> Loading...
                    </div>
                ) : (
                    <>
                        {/* Projects Sections */}
                        {['pending', 'approved', 'rejected', 'assigned'].includes(activeSection) && (
                            <div className="projects-section">
                                <div className="section-header">
                                    <h2 className="section-title">
                                        {activeSection === 'pending' && 'Pending Projects'}
                                        {activeSection === 'approved' && 'Approved Projects'}
                                        {activeSection === 'rejected' && 'Rejected Projects'}
                                        {activeSection === 'assigned' && 'Assigned Projects'}
                                    </h2>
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
                                                <th>Domain</th>
                                                <th>Technology</th>
                                                <th>Group Members</th>
                                                <th>Status</th>
                                                <th>Faculty Guide</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {getFilteredProjects().map(project => (
                                                <tr key={project.id} className="project-row">
                                                    <td>
                                                        <div className="project-title-cell">
                                                            <strong 
                                                                className="project-title-clickable"
                                                                onClick={() => {
                                                                    setSelectedProject(project);
                                                                    setShowProjectDetailsModal(true);
                                                                }}
                                                                title="Click to view full details"
                                                            >
                                                                {project.title}
                                                            </strong>
                                                            <div className="project-abstract">
                                                                <strong>Abstract:</strong> {project.abstraction.length > 100 ? 
                                                                    `${project.abstraction.substring(0, 100)}...` : 
                                                                    project.abstraction}
                                                            </div>
                                                            {project.feedback && (
                                                                <div className="feedback-section">
                                                                    <strong>Feedback:</strong> {project.feedback.length > 50 ? 
                                                                        `${project.feedback.substring(0, 50)}...` : 
                                                                        project.feedback}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td>{project.student_name}</td>
                                                    <td>{project.enrollment_number}</td>
                                                    <td>{project.domain}</td>
                                                    <td>{project.technology}</td>
                                                    <td>{project.group_members}</td>
                                                    <td>
                                                        <span className={`status-badge ${project.status}`}>
                                                            {project.status}
                                                        </span>
                                                    </td>
                                                    <td>{project.faculty_guide_name || 'Not assigned'}</td>
                                                    <td>
                                                        <div className="project-actions">
                                                            {activeSection === 'pending' && (
                                                                <>
                                                                    <button 
                                                                        className="approve-btn"
                                                                        onClick={() => handleApprove(project.id)}
                                                                    >
                                                                        <i className="fas fa-check"></i> Approve
                                                                    </button>
                                                                    <button 
                                                                        className="reject-btn"
                                                                        onClick={() => {
                                                                            setSelectedProject(project);
                                                                            setShowFeedbackModal(true);
                                                                        }}
                                                                    >
                                                                        <i className="fas fa-times"></i> Reject
                                                                    </button>
                                                                </>
                                                            )}
                                                            {activeSection === 'approved' && !project.faculty_guide_id && (
                                                                <button 
                                                                    className="assign-guide-btn"
                                                                    onClick={() => {
                                                                        setSelectedProject(project);
                                                                        setShowAssignGuideModal(true);
                                                                    }}
                                                                >
                                                                    <i className="fas fa-user-plus"></i> Assign Guide
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Faculty Ideas Section */}
                        {activeSection === 'faculty-ideas' && (
                            <div className="faculty-ideas-section">
                                <h2 className="section-title">Faculty Research Ideas</h2>
                                <div className="ideas-grid">
                                    {facultyIdeas.map(idea => (
                                        <div key={idea.id} className="idea-card">
                                            <div className="idea-header">
                                                <h3>{idea.title}</h3>
                                                <span className="domain-badge">{idea.domain}</span>
                                            </div>
                                            <div className="idea-body">
                                                <p className="faculty-name">
                                                    <i className="fas fa-user-tie"></i> {idea.faculty_name}
                                                </p>
                                                <div className="idea-abstract">
                                                    <h4>Abstract</h4>
                                                    <p>{idea.abstract}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Assign Guide Section */}
                        {activeSection === 'assign-guide' && (
                            <div className="assign-guide-section">
                                <h2 className="section-title">Assign Faculty Guide</h2>
                                <div className="projects-grid">
                                    {projects
                                        .filter(p => p.status === 'approved' && !p.faculty_guide_id)
                                        .map(project => (
                                            <div key={project.id} className="project-card">
                                                <div className="project-header">
                                                    <h3>{project.title}</h3>
                                                </div>
                                                <div className="project-body">
                                                    <p><strong>Student:</strong> {project.student_name}</p>
                                                    <p><strong>Domain:</strong> {project.domain}</p>
                                                    <p><strong>Technology:</strong> {project.technology}</p>
                                                </div>
                                                <div className="project-actions">
                                                    <button 
                                                        className="assign-guide-btn"
                                                        onClick={() => {
                                                            setSelectedProject(project);
                                                            setShowAssignGuideModal(true);
                                                        }}
                                                    >
                                                        <i className="fas fa-user-plus"></i> Assign Guide
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Feedback Modal */}
            {showFeedbackModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-header">
                            <h3>Provide Feedback</h3>
                            <button onClick={() => setShowFeedbackModal(false)}>
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="modal-body">
                            <textarea
                                value={feedback}
                                onChange={(e) => setFeedback(e.target.value)}
                                placeholder="Enter your feedback..."
                                rows="4"
                            />
                        </div>
                        <div className="modal-footer">
                            <button 
                                className="cancel-btn"
                                onClick={() => setShowFeedbackModal(false)}
                            >
                                Cancel
                            </button>
                            <button 
                                className="submit-btn"
                                onClick={() => handleReject(selectedProject.id)}
                            >
                                Submit Feedback
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Assign Guide Modal */}
            {showAssignGuideModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <div className="modal-header">
                            <h3>Assign Faculty Guide</h3>
                            <button onClick={() => setShowAssignGuideModal(false)}>
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="modal-body">
                            <select
                                value={selectedFacultyGuide}
                                onChange={(e) => setSelectedFacultyGuide(e.target.value)}
                            >
                                <option value="">Select Faculty Guide</option>
                                {facultyMembers.map(faculty => (
                                    <option key={faculty.id} value={faculty.id}>
                                        {faculty.full_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="modal-footer">
                            <button 
                                className="cancel-btn"
                                onClick={() => setShowAssignGuideModal(false)}
                            >
                                Cancel
                            </button>
                            <button 
                                className="submit-btn"
                                onClick={handleAssignGuide}
                                disabled={!selectedFacultyGuide}
                            >
                                Assign Guide
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Project Details Modal */}
            {showProjectDetailsModal && selectedProject && (
                <div className="modal-overlay">
                    <div className="modal modal-wide">
                        <div className="modal-header">
                            <h3>Project Details</h3>
                            <button onClick={() => setShowProjectDetailsModal(false)}>
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="details-grid">
                                <div className="details-group">
                                    <h4>Basic Information</h4>
                                    <p><strong>Title:</strong> {selectedProject.title}</p>
                                    <p><strong>Project Type:</strong> {selectedProject.project_type}</p>
                                    <p><strong>Status:</strong> {selectedProject.status}</p>
                                </div>
                                <div className="details-group">
                                    <h4>Student</h4>
                                    <p><strong>Name:</strong> {selectedProject.student_name || 'N/A'}</p>
                                    <p><strong>Email:</strong> {selectedProject.student_email || 'N/A'}</p>
                                    <p><strong>Enrollment No.:</strong> {selectedProject.enrollment_number || 'N/A'}</p>
                                    <p><strong>Contact:</strong> {selectedProject.student_contact || 'N/A'}</p>
                                </div>
                                <div className="details-group">
                                    <h4>Technical</h4>
                                    <p><strong>Domain:</strong> {selectedProject.domain}</p>
                                    <p><strong>Technology:</strong> {selectedProject.technology}</p>
                                    <p><strong>Group Members:</strong> {selectedProject.group_members}</p>
                                </div>
                                <div className="details-group">
                                    <h4>Timeline</h4>
                                    <p><strong>Start Date:</strong> {selectedProject.start_date || 'Not specified'}</p>
                                    <p><strong>Expected Completion:</strong> {selectedProject.expected_completion || 'Not specified'}</p>
                                    <p><strong>Current Phase:</strong> {selectedProject.current_phase || 'Not started'}</p>
                                    <p><strong>Next Milestone:</strong> {selectedProject.next_milestone || 'Not set'}</p>
                                </div>
                                <div className="details-group">
                                    <h4>Faculty Guide</h4>
                                    <p><strong>Name:</strong> {selectedProject.faculty_guide_name || 'Not assigned'}</p>
                                    <p><strong>Email:</strong> {selectedProject.faculty_guide_email || 'N/A'}</p>
                                </div>
                            </div>
                            <div className="details-abstract">
                                <h4>Abstract</h4>
                                <p>{selectedProject.abstraction}</p>
                            </div>
                            {selectedProject.feedback && (
                                <div className="details-feedback">
                                    <h4>Feedback</h4>
                                    <p>{selectedProject.feedback}</p>
                                </div>
                            )}
                            <div className="details-meta">
                                <p><strong>Submitted:</strong> {selectedProject.submission_date || selectedProject.created_at || 'N/A'}</p>
                                <p><strong>Last Updated:</strong> {selectedProject.updated_at || 'N/A'}</p>
                            </div>
                        </div>
                        <div className="modal-footer">
                            {selectedProject.status === 'pending' && (
                                <>
                                    <button 
                                        className="approve-btn"
                                        onClick={() => {
                                            handleApprove(selectedProject.id);
                                            setShowProjectDetailsModal(false);
                                        }}
                                    >
                                        <i className="fas fa-check"></i> Approve
                                    </button>
                                    <button 
                                        className="reject-btn"
                                        onClick={() => {
                                            setShowProjectDetailsModal(false);
                                            setShowFeedbackModal(true);
                                        }}
                                    >
                                        <i className="fas fa-times"></i> Reject
                                    </button>
                                </>
                            )}
                            <button 
                                className="cancel-btn"
                                onClick={() => setShowProjectDetailsModal(false)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MiniProjectCoordinatorDashboard; 