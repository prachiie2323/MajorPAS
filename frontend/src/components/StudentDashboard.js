import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './StudentDashboard.css';
import { Link } from 'react-router-dom';

const StudentDashboard = () => {
    const [projectDetails, setProjectDetails] = useState({
        title: '',
        abstraction: '',
        groupMembers: '',
        domain: '',
        technology: '',
        projectType: 'miniproject',
        startDate: '',
        expectedCompletion: '',
        currentPhase: '',
        nextMilestone: '',
        studentContact: '',
    });

    const [error, setError] = useState('');
    const [projects, setProjects] = useState([]);
    const [message, setMessage] = useState('');
    const [viewProjects, setViewProjects] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [isProjectVisible, setIsProjectVisible] = useState(false);
    const [isUploadVisible, setIsUploadVisible] = useState(false);
    const [isFacultyIdeasVisible, setIsFacultyIdeasVisible] = useState(false);
    const [activeSection, setActiveSection] = useState('dashboard');
    const [facultyIdeas, setFacultyIdeas] = useState([]);
    const [selectedIdea, setSelectedIdea] = useState(null);
    const [facultyIdeasLoading, setFacultyIdeasLoading] = useState(false);
    const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState(null);

    const [pptFile, setPptFile] = useState(null);
    const [synopsisFile, setSynopsisFile] = useState(null);
    const [reportFile, setReportFile] = useState(null);
    const [sourceCodeFile, setSourceCodeFile] = useState(null);
    const [videoFile, setVideoFile] = useState(null);
    // Track project-specific video files
    const [projectVideos, setProjectVideos] = useState({});

    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [selectedProject, setSelectedProject] = useState(null);
    const [showProjectModal, setShowProjectModal] = useState(false);

    const [messages, setMessages] = useState([]);
    const [showMessages, setShowMessages] = useState(false);
    const [selectedProjectForMessages, setSelectedProjectForMessages] = useState(null);

    // Get student information from localStorage
    const studentId = localStorage.getItem("studentId");
    const studentName = localStorage.getItem("studentName");
    const studentEmail = localStorage.getItem("studentEmail");

    useEffect(() => {
        // Check if student is logged in
        if (!studentId) {
            window.location.href = '/login';
            return;
        }

        // Fetch student's projects
        fetchStudentProjects();
    }, [studentId]);

    const fetchStudentProjects = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:5000/student-projects/${studentId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            setViewProjects(response.data.data || []);
        } catch (err) {
            setError('Error fetching projects. Please try again.');
        }
    };

    // New function to fetch faculty ideas
    const fetchFacultyIdeas = async () => {
        try {
            setFacultyIdeasLoading(true);
            const response = await axios.get('http://localhost:5000/api/ideas');
            setFacultyIdeas(response.data.data || []);
            setFacultyIdeasLoading(false);
        } catch (err) {
            console.error('Error fetching faculty ideas:', err);
            setFacultyIdeasLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setProjectDetails(prev => ({ ...prev, [name]: value }));
    };

    // Handle input focus for styling
    const handleInputFocus = (e) => {
        e.target.parentNode.classList.add('focused');
    };
    
    // Handle input blur for styling
    const handleInputBlur = (e) => {
        e.target.parentNode.classList.remove('focused');
    };

const handleSubmitProject = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    const { title, abstraction, groupMembers, domain, technology, projectType } = projectDetails;
    
    if (!title || !abstraction || !groupMembers || !domain || !technology) {
        setError("All fields are required.");
        setLoading(false);
        return;
    }

    try {
        // Get JWT token from localStorage
        const token = localStorage.getItem('token');
        // Send project details, studentId, studentName, and studentEmail as before
        const response = await axios.post(
            'http://localhost:5000/submit-project',
            {
                    ...projectDetails
            },
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        );

        if (response.data.success) {
            setMessage("Project submitted successfully!");
            setProjectDetails({
                title: '',
                abstraction: '',
                groupMembers: '',
                domain: '',
                technology: '',
                projectType: 'miniproject',
            });
            if (isProjectVisible) {
                fetchStudentProjects();
            }
        } else {
            setError(response.data.message || "Failed to submit project");
        }
    } catch (error) {
        setError(error.response?.data?.message || "Error submitting project. Please try again.");
    } finally {
        setLoading(false);
    }
};

    // Function to get file icon based on file type
    const getFileIcon = (fileName) => {
        if (!fileName) return 'fas fa-file';
        
        const extension = fileName.split('.').pop().toLowerCase();
        
        if (['ppt', 'pptx'].includes(extension)) return 'fas fa-file-powerpoint';
        if (['pdf'].includes(extension)) return 'fas fa-file-pdf';
        if (['zip', 'rar'].includes(extension)) return 'fas fa-file-archive';
        if (['mp4', 'mov', 'avi', 'webm'].includes(extension)) return 'fas fa-file-video';
        
        return 'fas fa-file';
    };

    // Function to format file size
    const formatFileSize = (size) => {
        if (size < 1024) return size + ' B';
        else if (size < 1024 * 1024) return (size / 1024).toFixed(2) + ' KB';
        else return (size / (1024 * 1024)).toFixed(2) + ' MB';
    };

    // Handle file change with validation
    const handleFileChange = (e, setFile, fileType) => {
        const file = e.target.files[0];
        
        if (!file) return;
        
        // Check file size (limit to 10MB)
        if (file.size > 10 * 1024 * 1024) {
            setErrorMsg(`File ${file.name} is too large. Maximum file size is 10MB.`);
            return;
        }
        
        // Check file type based on extension
        const extension = file.name.split('.').pop().toLowerCase();
        let allowedExtensions = [];
        
        switch (fileType) {
            case 'ppt':
                allowedExtensions = ['ppt', 'pptx'];
                break;
            case 'pdf':
                allowedExtensions = ['pdf'];
                break;
            case 'zip':
                allowedExtensions = ['zip', 'rar'];
                break;
            case 'video':
                allowedExtensions = ['mp4', 'mov', 'avi', 'webm'];
                break;
            default:
                allowedExtensions = [];
        }
        
        if (allowedExtensions.length > 0 && !allowedExtensions.includes(extension)) {
            setErrorMsg(`Invalid file type. Allowed types for this field: ${allowedExtensions.join(', ')}`);
            return;
        }
        
        setFile(file);
        setErrorMsg('');
    };

    // Handle file upload
    const handleFileSubmit = async (e) => {
        e.preventDefault();
      
        // Basic validations
        if (!pptFile || !synopsisFile || !reportFile) {
          setErrorMsg('All mandatory files must be selected.');
          return;
        }
      
        // For major projects, check additional files
        if (
          projectDetails.projectType === "majorproject" &&
          (!sourceCodeFile || !videoFile)
        ) {
          setErrorMsg('Please upload source code and project video for Major Project.');
          return;
        }
      
        try {
            setIsSubmitting(true);
          const formData = new FormData();
          formData.append('pptFile', pptFile);
          formData.append('synopsisFile', synopsisFile);
          formData.append('reportFile', reportFile);

            formData.append('projectId', projectDetails.projectId);
          formData.append('projectType', projectDetails.projectType);
      
          // Conditionally append extra files
          if (projectDetails.projectType === "majorproject") {
            formData.append('sourceCodeFile', sourceCodeFile);
            formData.append('videoFile', videoFile);
          }
      
          const response = await axios.post('http://localhost:5000/upload-files', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
      
            setSuccessMsg('Files uploaded successfully! Your project files have been submitted.');
            
            // Clear file states after successful upload
          setPptFile(null);
          setSynopsisFile(null);
          setReportFile(null);
          setSourceCodeFile(null);
          setVideoFile(null);
            
          setErrorMsg('');
        } catch (error) {
          setErrorMsg('Error uploading files. Please try again.');
          setSuccessMsg('');
        } finally {
            setIsSubmitting(false);
        }
      };

    // Remove file handler
    const removeFile = (setFile) => {
        setFile(null);
    };

    const handleDownload = (projectType, fileType) => {
        let fileUrl = "";
        let fileName = "";
      
        if (projectType === "mini") {
            if (fileType === "ppt") {
                fileUrl = "/templates/Mini_Project_Synopsis_PPT.pptx"; // Path in public folder
                fileName = "standard_ppt_template.pptx";
            } else if (fileType === "synopsis") {
                fileUrl = "/templates/MiniProjectSynopsis.docx"; // Path in public folder
                fileName = "synopsis_template.docx";
            }
        } else if (projectType === "major") {
            if (fileType === "ppt") {
                fileUrl = "/templates/Major_Project_PPT.pptx"; // Path in public folder
                fileName = "major_ppt_template.pptx";
            } else if (fileType === "synopsis") {
                fileUrl = "/templates/MajorProjectSynopsis.docx"; // Path in public folder
                fileName = "major_synopsis_template.docx";
            }
        }
      
        if (fileUrl) {
            // Handle possible 404 errors for missing files
            fetch(fileUrl)
                .then(response => {
                    if (response.ok) {
            const link = document.createElement("a");
            link.href = fileUrl;
            link.download = fileName;
            link.click();
                    } else {
                        alert(`Template file not found. Please contact your administrator to provide the ${fileName} template.`);
                    }
                })
                .catch(error => {
                    console.error('Error downloading template:', error);
                    alert("Error downloading template. Please try again later.");
                });
        } else {
            alert("Download path not set for this file yet.");
        }
    };
    
    const downloadSynopsisDoc = (projectType) => {
        const fileUrl = projectType === "miniproject"
            ? "/templates/MiniProjectSynopsis.docx" // Path in public folder
            : "/templates/MajorProjectSynopsis.docx"; // Path in public folder
    
        const fileName = projectType === "miniproject"
            ? "synopsis_template.docx"
            : "major_synopsis_template.docx";
    
        // Handle possible 404 errors for missing files
        fetch(fileUrl)
            .then(response => {
                if (response.ok) {
            const link = document.createElement("a");
            link.href = fileUrl;
            link.download = fileName;
            link.click();
        } else {
                    alert(`Synopsis template file not found. Please contact your administrator to provide the ${fileName} template.`);
        }
            })
            .catch(error => {
                console.error('Error downloading synopsis template:', error);
                alert("Error downloading synopsis template. Please try again later.");
            });
    };
    
    const downloadReportDoc = (projectType) => {
        const fileUrl = projectType === "miniproject"
            ? "/templates/final_Report_.docx" // Path in public folder
            : "/templates/Major_Project_Report.docx"; // Path in public folder
    
        const fileName = projectType === "miniproject"
            ? "report_template.docx"
            : "major_project_report.docx";
    
        // Handle possible 404 errors for missing files
        fetch(fileUrl)
            .then(response => {
                if (response.ok) {
            const link = document.createElement("a");
            link.href = fileUrl;
            link.download = fileName;
            link.click();
        } else {
                    alert(`Report template file not found. Please contact your administrator to provide the ${fileName} template.`);
                }
            })
            .catch(error => {
                console.error('Error downloading report template:', error);
                alert("Error downloading report template. Please try again later.");
            });
    };

    // Logout handler
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('studentId');
        localStorage.removeItem('studentName');
        localStorage.removeItem('studentEmail');
        window.location.href = '/login';
    };

    // Add the handleVideoSubmit function somewhere after handleFileSubmit
    const handleVideoSubmit = async (projectId) => {
        const videoToUpload = projectVideos[projectId];
        
        if (!videoToUpload) {
            setErrorMsg('Please select a video file first.');
            return;
        }
        
        if (videoToUpload.size > 100 * 1024 * 1024) {
            setErrorMsg('Video file is too large. Maximum size is 100MB.');
            return;
        }
        
        try {
            setIsSubmitting(true);
            setErrorMsg('');
            setSuccessMsg('');
            
            const formData = new FormData();
            formData.append('videoFile', videoToUpload);
            formData.append('projectId', projectId);
            
            const response = await axios.post('http://localhost:5000/upload-project-video', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
            });
            
            if (response.data.success) {
                setSuccessMsg('Project video uploaded successfully!');
                // Clear just this project's video from state
                setProjectVideos(prev => {
                    const newState = {...prev};
                    delete newState[projectId];
                    return newState;
                });
                
                // Refresh the projects list to show the updated video status
                await fetchStudentProjects();
            } else {
                setErrorMsg(response.data.message || 'Error uploading video. Please try again.');
            }
        } catch (error) {
            console.error('Video upload error:', error);
            setErrorMsg(error.response?.data?.message || 'Error uploading video. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle project deletion
    const handleDeleteClick = (project) => {
        setProjectToDelete(project);
        setDeleteConfirmVisible(true);
    };

    const confirmDelete = async () => {
        if (!projectToDelete) return;
        
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const response = await axios.delete(
                `http://localhost:5000/delete-project/${projectToDelete.id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            
            if (response.data.success) {
                setMessage("Project deleted successfully!");
                fetchStudentProjects(); // Refresh the project list
            } else {
                setError(response.data.message || "Failed to delete project");
            }
        } catch (error) {
            setError(error.response?.data?.message || "Error deleting project. Please try again.");
        } finally {
            setLoading(false);
            setDeleteConfirmVisible(false);
            setProjectToDelete(null);
        }
    };

    const handleUpdateProject = async (projectId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.put(
                `http://localhost:5000/update-project/${projectId}`,
                {
                    start_date: projectDetails.startDate,
                    expected_completion: projectDetails.expectedCompletion,
                    current_phase: projectDetails.currentPhase,
                    next_milestone: projectDetails.nextMilestone,
                    student_contact: projectDetails.studentContact,
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (response.data.success) {
                setMessage("Project details updated successfully!");
                fetchStudentProjects();
                setShowProjectModal(false);
            } else {
                setError(response.data.message || "Failed to update project details");
            }
        } catch (error) {
            setError(error.response?.data?.message || "Error updating project details. Please try again.");
        }
    };

    // Add this function to fetch messages
    const fetchMessages = async (projectId = null) => {
        try {
            const token = localStorage.getItem('token');
            const url = projectId 
                ? `http://localhost:5000/api/messages?project_id=${projectId}`
                : 'http://localhost:5000/api/messages';
            
            const response = await axios.get(url, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (response.data.success) {
                setMessages(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    // Add this function to mark messages as read
    const markMessageAsRead = async (messageId) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(
                `http://localhost:5000/api/messages/${messageId}/read`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
        } catch (error) {
            console.error('Error marking message as read:', error);
        }
    };

    // Add this to your useEffect
    useEffect(() => {
        if (showMessages) {
            fetchMessages(selectedProjectForMessages?.id);
        }
    }, [showMessages, selectedProjectForMessages]);

    // Add this to your project card JSX
    const renderMessagesButton = (project) => (
        <button 
            className="view-messages-btn"
            onClick={() => {
                setSelectedProjectForMessages(project);
                setShowMessages(true);
            }}
        >
            <i className="fas fa-envelope"></i> View Messages
        </button>
    );

    // Add this to your JSX where you want to show messages
    const renderMessagesModal = () => (
        showMessages && (
            <div className="messages-modal-overlay">
                <div className="messages-modal">
                    <div className="messages-modal-header">
                        <h3>Messages for {selectedProjectForMessages?.title}</h3>
                        <button 
                            className="close-modal-btn"
                            onClick={() => {
                                setShowMessages(false);
                                setSelectedProjectForMessages(null);
                            }}
                        >
                            <i className="fas fa-times"></i>
                        </button>
                    </div>
                    <div className="messages-list">
                        {messages.length === 0 ? (
                            <p className="no-messages">No messages yet</p>
                        ) : (
                            messages.map(message => (
                                <div 
                                    key={message.id} 
                                    className={`message-item ${message.sender_id === studentId ? 'sent' : 'received'}`}
                                    onMouseEnter={() => !message.is_read && markMessageAsRead(message.id)}
                                >
                                    <div className="message-header">
                                        <span className="sender-name">
                                            {message.sender_id === studentId ? 'You' : message.sender_name}
                                        </span>
                                        <span className="message-time">
                                            {new Date(message.created_at).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="message-content">
                                        {message.message}
                                    </div>
                                    {!message.is_read && message.receiver_id === studentId && (
                                        <span className="unread-badge">New</span>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        )
    );

    return (
        <div className="dashboard-wrapper">
            {/* Sidebar */}
            <div className="sidebar">
                <div className="sidebar-header">
                    <h3>Student Portal</h3>
                    </div>
                <ul className="sidebar-menu">
                    <li 
                        className={activeSection === 'dashboard' ? 'active' : ''} 
                        onClick={() => setActiveSection('dashboard')}
                    >
                        <i className="fas fa-home sidebar-icon"></i>
                        Dashboard
                    </li>
                    <li 
                        className={activeSection === 'submit' ? 'active' : ''} 
                        onClick={() => {
                            setActiveSection('submit');
                            setIsFormVisible(true);
                            setIsProjectVisible(false);
                            setIsUploadVisible(false);
                            setIsFacultyIdeasVisible(false);
                        }}
                    >
                        <i className="fas fa-file-upload sidebar-icon"></i>
                        Submit Project
                    </li>
                    <li 
                        className={activeSection === 'view' ? 'active' : ''} 
    onClick={() => {
                            setActiveSection('view');
                setIsFormVisible(false);
                            setIsProjectVisible(true);
                            setIsUploadVisible(false);
                            setIsFacultyIdeasVisible(false);
                            fetchStudentProjects();
                        }}
                    >
                        <i className="fas fa-list sidebar-icon"></i>
                        View Projects
                    </li>
                    <li 
                        className={activeSection === 'upload' ? 'active' : ''} 
                        onClick={() => {
                            setActiveSection('upload');
                            setIsFormVisible(false);
                            setIsProjectVisible(false);
                            setIsUploadVisible(true);
                            setIsFacultyIdeasVisible(false);
                        }}
                    >
                        <i className="fas fa-upload sidebar-icon"></i>
                        Upload Files
                    </li>
                    <li 
                        className={activeSection === 'faculty-ideas' ? 'active' : ''} 
                        onClick={() => {
                            setActiveSection('faculty-ideas');
                            setIsFormVisible(false);
                            setIsProjectVisible(false);
                            setIsUploadVisible(false);
                            setIsFacultyIdeasVisible(true);
                            fetchFacultyIdeas();
                        }}
                    >
                        <i className="fas fa-lightbulb sidebar-icon"></i>
                        Faculty Ideas
                    </li>
                    <li 
                        className={activeSection === 'templates' ? 'active' : ''} 
                        onClick={() => {
                            setActiveSection('templates');
                            setIsFormVisible(false);
                            setIsProjectVisible(false);
                            setIsUploadVisible(true); // Using upload section but scrolling to templates
                            setIsFacultyIdeasVisible(false);
                            // Adding a small delay to ensure the section is rendered before scrolling
                            setTimeout(() => {
                                const templatesSection = document.querySelector('.template-downloads');
                                if (templatesSection) {
                                    templatesSection.scrollIntoView({ behavior: 'smooth' });
                                    templatesSection.style.animation = 'highlight 2s';
                                }
                            }, 100);
                        }}
                    >
                        <i className="fas fa-file-download sidebar-icon"></i>
                        Templates
                    </li>
                </ul>
                <div className="sidebar-footer">
                    <button onClick={handleLogout} className="logout-btn-sidebar">
                        <i className="fas fa-sign-out-alt"></i> Logout
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="dashboard-content">
                {/* Add style for highlight animation */}
                <style>
                    {`
                    @keyframes highlight {
                        0% { background-color: rgba(100, 255, 218, 0.1); box-shadow: 0 0 15px rgba(100, 255, 218, 0.5); }
                        50% { background-color: rgba(100, 255, 218, 0.3); box-shadow: 0 0 20px rgba(100, 255, 218, 0.8); }
                        100% { background-color: rgba(100, 255, 218, 0.1); box-shadow: 0 0 15px rgba(100, 255, 218, 0.5); }
                    }
                    `}
                </style>
                
                {/* Header */}
                <div className="dashboard-header">
                    <div className="header-left">
                        <h2>Student Dashboard</h2>
                        <div className="breadcrumb">
                            <span>Home</span> / 
                            <span className="active-crumb">
                                {activeSection === 'dashboard' && 'Dashboard'}
                                {activeSection === 'submit' && 'Submit Project'}
                                {activeSection === 'view' && 'View Projects'}
                                {activeSection === 'upload' && 'Upload Files'}
                                {activeSection === 'faculty-ideas' && 'Faculty Ideas'}
                            </span>
                        </div>
                    </div>
                    <div className="header-right">
                        <div className="user-info">
                            <div className="user-avatar">
                                {studentName?.charAt(0) || 'S'}
                            </div>
                            <div className="user-details">
                                <span className="user-name">{studentName}</span>
                                <span className="user-email">{studentEmail}</span>
                            </div>
                            <button onClick={handleLogout} className="logout-btn">
                                <i className="fas fa-sign-out-alt"></i>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Delete Confirmation Modal */}
                {deleteConfirmVisible && projectToDelete && (
                    <div className="delete-confirm-overlay">
                        <div className="delete-confirm-modal">
                            <h4>Delete Project</h4>
                            <p>Are you sure you want to delete the project "{projectToDelete.title}"?</p>
                            <p className="delete-warning">This action cannot be undone.</p>
                            
                            <div className="delete-confirm-actions">
                                <button 
                                    className="confirm-delete-btn"
                                    onClick={confirmDelete}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin"></i> Deleting...
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-trash-alt"></i> Delete Project
                                        </>
                                    )}
                                </button>
                                <button 
                                    className="cancel-delete-btn"
                                    onClick={() => {
                                        setDeleteConfirmVisible(false);
                                        setProjectToDelete(null);
                                    }}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Dashboard Overview Section */}
                {activeSection === 'dashboard' && (
                    <div className="dashboard-overview">
                        <div className="welcome-card">
                            <h3>Welcome back, {studentName}</h3>
                            <p>Manage and track your project submissions through this dashboard.</p>
                        </div>
                        
                        <div className="stats-cards">
                            <div className="stat-card">
                                <div className="stat-icon pending-icon">
                                    <i className="fas fa-clock"></i>
                                </div>
                                <div className="stat-info">
                                    <h4>{viewProjects.filter(p => p.status === 'pending').length}</h4>
                                    <p>Pending Projects</p>
                                </div>
                            </div>
                            
                            <div className="stat-card">
                                <div className="stat-icon approved-icon">
                                    <i className="fas fa-check-circle"></i>
                                </div>
                                <div className="stat-info">
                                    <h4>{viewProjects.filter(p => p.status === 'approved').length}</h4>
                                    <p>Approved Projects</p>
                                </div>
                            </div>
                            
                            <div className="stat-card">
                                <div className="stat-icon rejected-icon">
                                    <i className="fas fa-times-circle"></i>
                                </div>
                                <div className="stat-info">
                                    <h4>{viewProjects.filter(p => p.status === 'rejected').length}</h4>
                                    <p>Rejected Projects</p>
                                </div>
                            </div>
                            
                            <div className="stat-card">
                                <div className="stat-icon total-icon">
                                    <i className="fas fa-folder"></i>
                                </div>
                                <div className="stat-info">
                                    <h4>{viewProjects.length}</h4>
                                    <p>Total Submissions</p>
                                </div>
                            </div>
                        </div>

                        <div className="quick-actions">
                            <h3>Quick Actions</h3>
                            <div className="action-buttons">
                                <button className="action-btn" onClick={() => {
                                    setActiveSection('submit');
                                    setIsFormVisible(true);
                                    setIsProjectVisible(false);
                                    setIsUploadVisible(false);
                                    setIsFacultyIdeasVisible(false);
                                }}>
                                    <i className="fas fa-plus-circle"></i>
                                    New Project
                                </button>
                                
                                <button className="action-btn" onClick={() => {
                                    setActiveSection('view');
                                    setIsFormVisible(false);
                                    setIsProjectVisible(true);
                                    setIsUploadVisible(false);
                                    setIsFacultyIdeasVisible(false);
                                    fetchStudentProjects();
                                }}>
                                    <i className="fas fa-eye"></i>
                                    View Projects
                                </button>
                                
                                <button className="action-btn" onClick={() => {
                                    setActiveSection('upload');
                                    setIsFormVisible(false);
                                    setIsProjectVisible(false);
                                    setIsUploadVisible(true);
                                    setIsFacultyIdeasVisible(false);
                                }}>
                                    <i className="fas fa-upload"></i>
                                    Upload Files
                                </button>
                                
                                <button className="action-btn" onClick={() => {
                                    setActiveSection('faculty-ideas');
                                    setIsFormVisible(false);
                                    setIsProjectVisible(false);
                                    setIsUploadVisible(false);
                                    setIsFacultyIdeasVisible(true);
                                    fetchFacultyIdeas();
                                }}>
                                    <i className="fas fa-lightbulb"></i>
                                    Browse Faculty Ideas
                                </button>
                                
                                <button className="action-btn" onClick={() => {
                                    setActiveSection('templates');
                                    setIsFormVisible(false);
                                    setIsProjectVisible(false);
                                    setIsUploadVisible(true);
                                    setIsFacultyIdeasVisible(false);
                                    // Scrolling to templates section after a delay
                                    setTimeout(() => {
                                        const templatesSection = document.querySelector('.template-downloads');
                                        if (templatesSection) {
                                            templatesSection.scrollIntoView({ behavior: 'smooth' });
                                            templatesSection.style.animation = 'highlight 2s';
                                        }
                                    }, 100);
                                }}>
                                    <i className="fas fa-file-download"></i>
                                    Download Templates
                                </button>
                            </div>
                        </div>

                        {viewProjects.length > 0 && (
                            <div className="recent-projects">
                                <h3>Recent Submissions</h3>
                                <div className="recent-project-list">
                                    {viewProjects.slice(0, 3).map(project => (
                                        <div className="recent-project-item" key={project.id}>
                                            <div className="project-header">
                                                <h4>{project.title}</h4>
                                                <span className={`status-badge status-${project.status || 'pending'}`}>
                                                    {project.status || 'Pending'}
                                                </span>
                                            </div>
                                            <p className="project-date">Submitted: {new Date(project.submission_date).toLocaleDateString()}</p>
                                            <p className="project-type">Type: {project.project_type}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Submit Project Form */}
                {isFormVisible && (
                    <div className="form-section">
                        <div className="section-header">
                            <h3>Submit New Project</h3>
                            <p>Fill out the form below to submit your project proposal.</p>
                        </div>

                        {message && <div className="success-message">{message}</div>}
                        {error && <div className="error-message">{error}</div>}

                        <form onSubmit={handleSubmitProject} className="project-form">
                            <div className="input-group">
                                <label htmlFor="title">Project Title</label>
                                <input
                                    type="text"
                                    id="title"
                                    name="title"
                                    value={projectDetails.title}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter project title"
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
                                />
                            </div>

                            <div className="input-group">
                                <label htmlFor="projectType">Project Type</label>
    <select
      id="projectType"
      name="projectType"
      value={projectDetails.projectType}
      onChange={handleInputChange}
      required
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
    >
      <option value="miniproject">Mini Project</option>
      <option value="majorproject">Major Project</option>
    </select>
                            </div>

                            <div className="input-group">
                                <label htmlFor="domain">Domain</label>
                                <input
                                    type="text"
                                    id="domain"
                                    name="domain"
                                    value={projectDetails.domain}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="e.g. Web Development, AI, IoT"
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
                                />
                            </div>

                            <div className="input-group">
                                <label htmlFor="technology">Technology Stack</label>
                                <input
                                    type="text"
                                    id="technology"
                                    name="technology"
                                    value={projectDetails.technology}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="e.g. React, Node.js, MongoDB"
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
                                />
                            </div>

                            <div className="input-group">
                                <label htmlFor="abstraction">Project Abstract</label>
                                <textarea
                                    id="abstraction"
                                    name="abstraction"
                                    value={projectDetails.abstraction}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Provide a detailed description of your project"
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
                                ></textarea>
                            </div>

                            <div className="input-group">
                                <label htmlFor="groupMembers">Group Members</label>
                                <textarea
                                    id="groupMembers"
                                    name="groupMembers"
                                    value={projectDetails.groupMembers}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="Enter names and enrollment numbers of all group members"
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
                                ></textarea>
                            </div>

                            <button type="submit" className="submit-btn" disabled={loading}>
                                {loading ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin"></i>
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-paper-plane"></i>
                                        Submit Project
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                )}

                {/* View Projects Section */}
                {isProjectVisible && (
                    <div className="projects-section">
                        <div className="section-header">
                            <h3>My Project Submissions</h3>
                            <p>View and track the status of all your project submissions.</p>
                        </div>

                        {viewProjects.length === 0 ? (
                            <div className="no-projects">
                                <div className="no-data-icon">
                                    <i className="fas fa-folder-open"></i>
                                </div>
                                <h4>No projects submitted yet</h4>
                                <p>Click on "Submit Project" to make your first submission.</p>
                                <button 
                                    className="action-btn" 
                                    onClick={() => {
                                        setActiveSection('submit');
                                        setIsFormVisible(true);
                                        setIsProjectVisible(false);
                                        setIsUploadVisible(false);
                                    }}
                                >
                                    <i className="fas fa-plus-circle"></i>
                                    Submit New Project
                                </button>
                            </div>
                        ) : (
                            <div className="projects-table-container">
                                <table className="projects-table">
                                    <thead>
                                        <tr>
                                            <th>Project Title</th>
                                            <th>Domain</th>
                                            <th>Technology</th>
                                            <th>Group Members</th>
                                            <th>Status</th>
                                            <th>Faculty Guide</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {viewProjects.map((project) => (
                                            <tr key={project.id} className="project-row">
                                                <td>
                                                    <div className="project-title-cell">
                                                        <strong>{project.title}</strong>
                                                        {project.feedback && (
                                                            <div className="feedback-section">
                                                                <strong>Feedback:</strong> {project.feedback}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>{project.domain}</td>
                                                <td>{project.technology}</td>
                                                <td>{project.group_members}</td>
                                                <td>
                                                    <span className={`status-badge ${project.status.toLowerCase()}`}>
                                                        {project.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    {project.faculty_guide_name ? (
                                                        <div>
                                                            <div>{project.faculty_guide_name}</div>
                                                            <div className="guide-email">{project.faculty_guide_email}</div>
                                                        </div>
                                                    ) : (
                                                        'Not assigned'
                                                    )}
                                                </td>
                                                <td>
                                                    <div className="project-actions">
                                                        {renderMessagesButton(project)}
                                                        <button 
                                                            className="view-details-btn"
                                                            onClick={() => {
                                                                setSelectedProject(project);
                                                                setShowProjectModal(true);
                                                            }}
                                                        >
                                                            <i className="fas fa-eye"></i> Details
                                                        </button>
                                                        {project.status === 'approved' && project.video_url ? (
                                                            <a 
                                                                href={`http://localhost:5000${project.video_url}`} 
                                                                target="_blank" 
                                                                rel="noopener noreferrer"
                                                                className="view-video-btn"
                                                            >
                                                                <i className="fas fa-video"></i> Video
                                                            </a>
                                                        ) : project.status === 'rejected' ? (
                                                            <div className="rejected-actions">
                                                                <button 
                                                                    className="edit-project-btn"
                                                                    onClick={() => {
                                                                        // Set details for editing (not implemented yet)
                                                                        setActiveSection('submit');
                                                                        setIsFormVisible(true);
                                                                        setIsProjectVisible(false);
                                                                    }}
                                                                >
                                                                    <i className="fas fa-edit"></i> Edit
                                                                </button>
                                                                <button 
                                                                    className="delete-project-btn"
                                                                    onClick={() => handleDeleteClick(project)}
                                                                >
                                                                    <i className="fas fa-trash-alt"></i> Delete
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button 
                                                                className="edit-project-btn"
                                                                onClick={() => {
                                                                    // Set details for editing (not implemented yet)
                                                                    setActiveSection('submit');
                                                                    setIsFormVisible(true);
                                                                    setIsProjectVisible(false);
                                                                }}
                                                            >
                                                                <i className="fas fa-edit"></i> Edit
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* File Upload Section */}
                {isUploadVisible && (
                    <div className="file-upload-section">
                        <div className="section-header">
                            <h3>Upload Project Files</h3>
                            <p>Upload required documents for your project submission.</p>
                        </div>

                        {errorMsg && <div className="error-msg">{errorMsg}</div>}
                        {successMsg && <div className="success-msg">{successMsg}</div>}

                        <div className="template-downloads" style={{ marginBottom: '30px', marginTop: '20px', padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                            <h4 style={{ color: '#0a192f', marginBottom: '15px', fontSize: '18px' }}>Download Templates:</h4>
                            <div className="template-buttons">
                                <button 
                                    type="button" 
                                    className="template-btn"
                                    onClick={() => downloadSynopsisDoc(projectDetails.projectType)}
                                    style={{ backgroundColor: '#64ffda', color: '#0a192f', marginRight: '10px' }}
                                >
                                    <i className="fas fa-download"></i> Synopsis Template
                                </button>
                                <button 
                                    type="button" 
                                    className="template-btn"
                                    onClick={() => handleDownload(projectDetails.projectType === 'miniproject' ? 'mini' : 'major', 'ppt')}
                                    style={{ backgroundColor: '#64ffda', color: '#0a192f', marginRight: '10px' }}
                                >
                                    <i className="fas fa-download"></i> Presentation Template
                                </button>
                                <button 
                                    type="button" 
                                    className="template-btn"
                                    onClick={() => downloadReportDoc(projectDetails.projectType)}
                                    style={{ backgroundColor: '#64ffda', color: '#0a192f' }}
                                >
                                    <i className="fas fa-download"></i> Report Template
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleFileSubmit} className="upload-form">
                            <div className="file-input-group">
                                <label>
                                    <i className="fas fa-file-powerpoint"></i> Presentation (PPT)
                                    <span className="required">*</span>
                                </label>
                                
                                {!pptFile ? (
                                    <div className="file-upload-placeholder">
                                        <i className="fas fa-cloud-upload-alt"></i>
                                        <h4>Drag & drop your presentation file here</h4>
                                        <p>or click to browse (Supported formats: .ppt, .pptx)</p>
                                    </div>
                                ) : (
                                    <div className="file-preview">
                                        <div className="file-preview-icon">
                                            <i className={getFileIcon(pptFile.name)}></i>
                                        </div>
                                        <div className="file-preview-info">
                                            <h5>{pptFile.name}</h5>
                                            <p>{formatFileSize(pptFile.size)}</p>
                                        </div>
                                        <div className="file-preview-actions">
                                            <button type="button" onClick={() => removeFile(setPptFile)}>
                                                <i className="fas fa-times-circle"></i>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                
        <input
          type="file"
                                    onChange={(e) => handleFileChange(e, setPptFile, 'ppt')}
                                    accept=".ppt,.pptx"
          required
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
        />
                                <div className="file-hint">
                                    <i className="fas fa-info-circle"></i>
                                    Maximum file size: 10MB
                                </div>
      </div>

                            <div className="file-input-group">
                                <label>
                                    <i className="fas fa-file-pdf"></i> Project Synopsis
                                    <span className="required">*</span>
                                </label>
                                
                                {!synopsisFile ? (
                                    <div className="file-upload-placeholder">
                                        <i className="fas fa-cloud-upload-alt"></i>
                                        <h4>Drag & drop your synopsis file here</h4>
                                        <p>or click to browse (Supported format: .pdf)</p>
                                    </div>
                                ) : (
                                    <div className="file-preview">
                                        <div className="file-preview-icon">
                                            <i className={getFileIcon(synopsisFile.name)}></i>
                                        </div>
                                        <div className="file-preview-info">
                                            <h5>{synopsisFile.name}</h5>
                                            <p>{formatFileSize(synopsisFile.size)}</p>
                                        </div>
                                        <div className="file-preview-actions">
                                            <button type="button" onClick={() => removeFile(setSynopsisFile)}>
                                                <i className="fas fa-times-circle"></i>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                
        <input
          type="file"
                                    onChange={(e) => handleFileChange(e, setSynopsisFile, 'pdf')}
          accept=".pdf"
          required
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
        />
                                <div className="file-hint">
                                    <i className="fas fa-info-circle"></i>
                                    Maximum file size: 10MB
                                </div>
      </div>

                            <div className="file-input-group">
                                <label>
                                    <i className="fas fa-file-pdf"></i> Project Report
                                    <span className="required">*</span>
                                </label>
                                
                                {!reportFile ? (
                                    <div className="file-upload-placeholder">
                                        <i className="fas fa-cloud-upload-alt"></i>
                                        <h4>Drag & drop your report file here</h4>
                                        <p>or click to browse (Supported format: .pdf)</p>
                                    </div>
                                ) : (
                                    <div className="file-preview">
                                        <div className="file-preview-icon">
                                            <i className={getFileIcon(reportFile.name)}></i>
                                        </div>
                                        <div className="file-preview-info">
                                            <h5>{reportFile.name}</h5>
                                            <p>{formatFileSize(reportFile.size)}</p>
                                        </div>
                                        <div className="file-preview-actions">
                                            <button type="button" onClick={() => removeFile(setReportFile)}>
                                                <i className="fas fa-times-circle"></i>
                                            </button>
                                        </div>
                                    </div>
                                )}
                                
        <input
          type="file"
                                    onChange={(e) => handleFileChange(e, setReportFile, 'pdf')}
          accept=".pdf"
          required
                                    onFocus={handleInputFocus}
                                    onBlur={handleInputBlur}
        />
                                <div className="file-hint">
                                    <i className="fas fa-info-circle"></i>
                                    Maximum file size: 10MB
                                </div>
      </div>

      {projectDetails.projectType === "majorproject" && (
        <>
                                    <div className="file-input-group">
                                        <label>
                                            <i className="fas fa-file-archive"></i> Source Code
                                            <span className="required">*</span>
                                        </label>
                                        
                                        {!sourceCodeFile ? (
                                            <div className="file-upload-placeholder">
                                                <i className="fas fa-cloud-upload-alt"></i>
                                                <h4>Drag & drop your source code file here</h4>
                                                <p>or click to browse (Supported formats: .zip, .rar)</p>
                                            </div>
                                        ) : (
                                            <div className="file-preview">
                                                <div className="file-preview-icon">
                                                    <i className={getFileIcon(sourceCodeFile.name)}></i>
                                                </div>
                                                <div className="file-preview-info">
                                                    <h5>{sourceCodeFile.name}</h5>
                                                    <p>{formatFileSize(sourceCodeFile.size)}</p>
                                                </div>
                                                <div className="file-preview-actions">
                                                    <button type="button" onClick={() => removeFile(setSourceCodeFile)}>
                                                        <i className="fas fa-times-circle"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                        
            <input
              type="file"
                                            onChange={(e) => handleFileChange(e, setSourceCodeFile, 'zip')}
                                            accept=".zip,.rar"
                                            required={projectDetails.projectType === "majorproject"}
                                            onFocus={handleInputFocus}
                                            onBlur={handleInputBlur}
                                        />
                                        <div className="file-hint">
                                            <i className="fas fa-info-circle"></i>
                                            Maximum file size: 10MB
                                        </div>
          </div>

                                    <div className="file-input-group">
                                        <label>
                                            <i className="fas fa-film"></i> Project Demo Video
                                            <span className="required">*</span>
                                        </label>
                                        
                                        {!videoFile ? (
                                            <div className="file-upload-placeholder">
                                                <i className="fas fa-cloud-upload-alt"></i>
                                                <h4>Drag & drop your demo video file here</h4>
                                                <p>or click to browse (Supported formats: .mp4, .mov, .avi)</p>
                                            </div>
                                        ) : (
                                            <div className="file-preview">
                                                <div className="file-preview-icon">
                                                    <i className={getFileIcon(videoFile.name)}></i>
                                                </div>
                                                <div className="file-preview-info">
                                                    <h5>{videoFile.name}</h5>
                                                    <p>{formatFileSize(videoFile.size)}</p>
                                                </div>
                                                <div className="file-preview-actions">
                                                    <button type="button" onClick={() => removeFile(setVideoFile)}>
                                                        <i className="fas fa-times-circle"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                        
            <input
              type="file"
                                            onChange={(e) => handleFileChange(e, setVideoFile, 'video')}
                                            accept=".mp4,.mov,.avi"
                                            required={projectDetails.projectType === "majorproject"}
                                            onFocus={handleInputFocus}
                                            onBlur={handleInputBlur}
                                        />
                                        <div className="file-hint">
                                            <i className="fas fa-info-circle"></i>
                                            Maximum file size: 10MB
                                        </div>
          </div>
        </>
      )}

                            <button type="submit" className="upload-submit-btn" disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin"></i>
                                        Uploading Files...
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-cloud-upload-alt"></i>
                                        Upload Files
                                    </>
                                )}
                            </button>
    </form>
  </div>
)}

                {/* Faculty Ideas Section */}
                {isFacultyIdeasVisible && (
                    <div className="faculty-ideas-section">
                        <div className="section-header">
                            <h3>Faculty Research Ideas</h3>
                            <p>Browse research ideas submitted by faculty members that you can explore for your projects.</p>
                        </div>

                        {facultyIdeasLoading ? (
                            <div className="loading-spinner">
                                <i className="fas fa-spinner fa-spin"></i>
                                <p>Loading ideas...</p>
                            </div>
                        ) : facultyIdeas.length === 0 ? (
                            <div className="no-data">
                                <div className="no-data-icon">
                                    <i className="fas fa-lightbulb"></i>
                                </div>
                                <h4>No research ideas available</h4>
                                <p>There are currently no faculty research ideas to display.</p>
                            </div>
                        ) : (
                            <div className="faculty-ideas-container">
                                <div className="ideas-filter">
                                    <select 
                                        className="domain-filter"
                                        onChange={(e) => {
                                            if (e.target.value === 'all') {
                                                fetchFacultyIdeas();
                                            } else {
                                                const filtered = facultyIdeas.filter(idea => 
                                                    idea.domain === e.target.value
                                                );
                                                setFacultyIdeas(filtered);
                                            }
                                        }}
                                    >
                                        <option value="all">All Domains</option>
                                        <option value="Computer Science">Computer Science</option>
                                        <option value="Engineering">Engineering</option>
                                        <option value="Mathematics">Mathematics</option>
                                        <option value="Physics">Physics</option>
                                        <option value="Chemistry">Chemistry</option>
                                        <option value="Biology">Biology</option>
                                        <option value="Other">Other</option>
                                    </select>
                                    <div className="search-bar">
                                <input
                                    type="text"
                                            placeholder="Search ideas..." 
                                            onChange={(e) => {
                                                const searchTerm = e.target.value.toLowerCase();
                                                if (searchTerm === '') {
                                                    fetchFacultyIdeas();
                                                } else {
                                                    const filtered = facultyIdeas.filter(idea => 
                                                        idea.title.toLowerCase().includes(searchTerm) ||
                                                        (idea.abstract && idea.abstract.toLowerCase().includes(searchTerm)) ||
                                                        idea.faculty_name.toLowerCase().includes(searchTerm)
                                                    );
                                                    setFacultyIdeas(filtered);
                                                }
                                            }}
                                        />
                                        <i className="fas fa-search"></i>
                        </div>
                    </div>

                                <div className="ideas-grid">
                                    {facultyIdeas.map(idea => (
                                        <div 
                                            className="idea-card" 
                                            key={idea.id}
                                            onClick={() => setSelectedIdea(idea)}
                                        >
                                            <div className="idea-card-header">
                                                <h4>{idea.title}</h4>
                                                <span className="domain-badge">{idea.domain}</span>
                                    </div>
                                            <div className="idea-card-body">
                                                <p className="idea-abstract">{idea.abstract?.substring(0, 150) || 'No abstract available'}...</p>
                                                <p className="faculty-name">
                                                    <i className="fas fa-user-tie"></i> {idea.faculty_name}
                                                </p>
                                                <p className="idea-date">
                                                    <i className="fas fa-calendar-alt"></i> {idea.created_at ? new Date(idea.created_at).toLocaleDateString() : 'Date not available'}
                                                </p>
                                            </div>
                                            <div className="idea-card-footer">
                                                <button className="view-idea-btn">View Details</button>
                                                <button 
                                                    className="adopt-idea-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        // Always redirect to login page
                                                        navigate('/login', { 
                                                            state: { 
                                                                returnTo: '/studentdashboard',
                                                                ideaId: idea.id,
                                                                selectedIdea: idea
                                                            } 
                                                        });
                                                    }}
                                                >
                                                    Adopt for Your Project
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Idea Detail Modal */}
                        {selectedIdea && (
                            <div className="idea-modal-overlay">
                                <div className="idea-modal">
                                    <div className="idea-modal-header">
                                        <h3>{selectedIdea.title}</h3>
                                        <button 
                                            className="close-modal-btn"
                                            onClick={() => setSelectedIdea(null)}
                                        >
                                            <i className="fas fa-times"></i>
                    </button>
                </div>
                                    <div className="idea-modal-body">
                                        <div className="idea-meta">
                                            <p><strong>Domain:</strong> {selectedIdea.domain}</p>
                                            <p><strong>Faculty:</strong> {selectedIdea.faculty_name}</p>
                                            <p><strong>Submitted On:</strong> {selectedIdea.created_at ? new Date(selectedIdea.created_at).toLocaleDateString() : 'Date not available'}</p>
                                        </div>
                                        <div className="idea-full-abstract">
                                            <h4>Abstract</h4>
                                            <p>{selectedIdea.abstract || 'No abstract available'}</p>
                                        </div>
                                    </div>
                                    <div className="idea-modal-footer">
                                        <button 
                                            className="adopt-idea-btn"
                                            onClick={() => {
                                                setActiveSection('submit');
                                                setIsFormVisible(true);
                                                setIsProjectVisible(false);
                                                setIsUploadVisible(false);
                                                setIsFacultyIdeasVisible(false);
                                                setSelectedIdea(null);
                                                setProjectDetails({
                                                    ...projectDetails,
                                                    title: selectedIdea.title || '',
                                                    abstraction: selectedIdea.abstract ? `Based on faculty idea: ${selectedIdea.abstract.substring(0, 200)}...` : '',
                                                    domain: selectedIdea.domain || '',
                                                });
                                            }}
                                        >
                                            <i className="fas fa-check-circle"></i> Adopt for Your Project
                    </button>
                                        <button 
                                            className="close-btn"
                                            onClick={() => setSelectedIdea(null)}
                                        >
                                            Close
                    </button>
                </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Project Detail Modal */}
                {showProjectModal && selectedProject && (
                    <div className="project-modal-overlay">
                        <div className="project-modal">
                            <div className="project-modal-header">
                                <div className="modal-header-content">
                                    <h3>{selectedProject.title}</h3>
                                    <span className={`status-badge ${selectedProject.status.toLowerCase()}`}>
                                        {selectedProject.status}
                                    </span>
                                </div>
                                <button 
                                    className="close-modal-btn"
                                    onClick={() => {
                                        setShowProjectModal(false);
                                        setSelectedProject(null);
                                    }}
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>
                            <div className="project-modal-body">
                                <div className="project-meta">
                                    <p><strong>Domain:</strong> {selectedProject.domain}</p>
                                    <p><strong>Technology:</strong> {selectedProject.technology}</p>
                                    <p><strong>Group Members:</strong> {selectedProject.group_members}</p>
                                    <p><strong>Project Type:</strong> {selectedProject.project_type}</p>
                                    <p><strong>Submission Date:</strong> {new Date(selectedProject.submission_date).toLocaleDateString()}</p>
                                </div>

                                {selectedProject.faculty_guide_name ? (
                                    <div className="faculty-guide-section">
                                        <h4>Faculty Guide</h4>
                                        <p><strong>Name:</strong> {selectedProject.faculty_guide_name}</p>
                                        <p><strong>Email:</strong> {selectedProject.faculty_guide_email}</p>
                                    </div>
                                ) : selectedProject.status === 'approved' ? (
                                    <div className="faculty-guide-section pending">
                                        <h4>Faculty Guide</h4>
                                        <p>Faculty guide will be assigned soon.</p>
                                    </div>
                                ) : null}

                                <div className="project-abstract">
                                    <h4>Project Abstract</h4>
                                    <p>{selectedProject.abstraction}</p>
                                </div>

                                {selectedProject.feedback && (
                                    <div className="feedback-section">
                                        <h4>Faculty Feedback</h4>
                                        <p>{selectedProject.feedback}</p>
                                    </div>
                                )}

                                {selectedProject.status === 'approved' && !selectedProject.video_url && (
                                    <div className="video-upload-section">
                                        <h4>Upload Project Video</h4>
                                        <p>Please upload a video demonstration of your project.</p>
                                        <div className="video-upload-form">
                                            <input
                                                type="file"
                                                accept="video/*"
                                                onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                        if (file.size > 100 * 1024 * 1024) { // 100MB limit
                                                            setErrorMsg('Video file size should not exceed 100MB');
                                                            return;
                                                        }
                                                        setProjectVideos(prev => ({
                                                            ...prev,
                                                            [selectedProject.id]: file
                                                        }));
                                                    }
                                                }}
                                            />
                                            <button
                                                className="upload-video-btn"
                                                onClick={() => handleVideoSubmit(selectedProject.id)}
                                                disabled={!projectVideos[selectedProject.id]}
                                            >
                                                {loading ? (
                                                    <>
                                                        <i className="fas fa-spinner fa-spin"></i>
                                                        Uploading...
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="fas fa-upload"></i>
                                                        Upload Video
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {selectedProject.status === 'approved' && (
                                    <div className="project-update-section">
                                        <h4>Update Project Details</h4>
                                        <form onSubmit={(e) => {
                                            e.preventDefault();
                                            handleUpdateProject(selectedProject.id);
                                        }}>
                                            <div className="form-group">
                                                <label htmlFor="startDate">Start Date</label>
                                                <input
                                                    type="date"
                                                    id="startDate"
                                                    name="startDate"
                                                    value={projectDetails.startDate}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label htmlFor="expectedCompletion">Expected Completion Date</label>
                                                <input
                                                    type="date"
                                                    id="expectedCompletion"
                                                    name="expectedCompletion"
                                                    value={projectDetails.expectedCompletion}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label htmlFor="currentPhase">Current Phase</label>
                                                <select
                                                    id="currentPhase"
                                                    name="currentPhase"
                                                    value={projectDetails.currentPhase}
                                                    onChange={handleInputChange}
                                                    required
                                                >
                                                    <option value="">Select current phase</option>
                                                    <option value="Planning">Planning</option>
                                                    <option value="Design">Design</option>
                                                    <option value="Development">Development</option>
                                                    <option value="Testing">Testing</option>
                                                    <option value="Documentation">Documentation</option>
                                                    <option value="Final Review">Final Review</option>
                                                </select>
                                            </div>

                                            <div className="form-group">
                                                <label htmlFor="nextMilestone">Next Milestone</label>
                                                <input
                                                    type="text"
                                                    id="nextMilestone"
                                                    name="nextMilestone"
                                                    value={projectDetails.nextMilestone}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter next milestone"
                                                    required
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label htmlFor="studentContact">Contact Information</label>
                                                <input
                                                    type="text"
                                                    id="studentContact"
                                                    name="studentContact"
                                                    value={projectDetails.studentContact}
                                                    onChange={handleInputChange}
                                                    placeholder="Enter your contact information"
                                                    required
                                                />
                                            </div>

                                            <div className="form-actions">
                                                <button type="submit" className="update-btn">
                                                    <i className="fas fa-save"></i> Update Project Details
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}
                            </div>
                            <div className="project-modal-footer">
                                <button 
                                    className="close-btn"
                                    onClick={() => {
                                        setShowProjectModal(false);
                                        setSelectedProject(null);
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {renderMessagesModal()}
            </div>
        </div>
    );
};

export default StudentDashboard;
