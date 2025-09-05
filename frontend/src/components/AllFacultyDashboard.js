import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FiEdit, FiTrash2, FiX } from 'react-icons/fi';
import * as XLSX from 'xlsx';
import './AllFacultyDashboard.css';

const AllFacultyDashboard = () => {
  const [showForm, setShowForm] = useState(false);
  const [showIdeas, setShowIdeas] = useState(true);
  const [showAssignedProjects, setShowAssignedProjects] = useState(false);
  const [ideas, setIdeas] = useState([]);
  const [showAbstractPopup, setShowAbstractPopup] = useState(false);
  const [selectedAbstract, setSelectedAbstract] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [ideaToDelete, setIdeaToDelete] = useState(null);
  const [assignedProjects, setAssignedProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    id: null,
    title: '',
    abstract: '',
    domain: '',
    faculty_name: ''
  });
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);

  const facultyId = localStorage.getItem("facultyId");
  const facultyName = localStorage.getItem("facultyName") || "Faculty";
  const facultyEmail = localStorage.getItem("facultyEmail") || "";

  console.log('Faculty ID:', facultyId); // Debug log
  console.log('Faculty Name:', facultyName); // Debug log
  console.log('Faculty Email:', facultyEmail); // Debug log

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'abstract') {
      const words = value.trim().split(/\s+/).filter(word => word.length > 0);
      setWordCount(words.length);
    }
    setFormData({ ...formData, [name]: value });
  };

  // Fetch ideas from the server
  const fetchIdeas = async () => {
    try {
      console.log('Fetching faculty ideas...');
      const token = localStorage.getItem('token');
      
      // Check if we have authentication token
      if (!token) {
        console.error('No authentication token found');
        setError('Authentication required. Please login again.');
        return;
      }
      
      const res = await axios.get('http://localhost:5000/api/ideas', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      console.log('API response:', res.data);
      setIdeas(res.data.data || []);
    } catch (error) {
      console.error('Error fetching ideas:', error);
      
      // Handle 401 Unauthorized error
      if (error.response?.status === 401) {
        console.log('401 Unauthorized - clearing authentication data');
        // Clear authentication data
        localStorage.removeItem('token');
        localStorage.removeItem('facultyId');
        localStorage.removeItem('facultyName');
        localStorage.removeItem('facultyEmail');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        
        // Show error message
        setError('Session expired. Please login again.');
        
        // Redirect to login page after a short delay
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
        return;
      }
      
      let errorMessage = 'Failed to fetch ideas. Please try again.';
      
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
        errorMessage = error.response.data?.message || errorMessage;
      } else if (error.request) {
        // The request was made but no response was received
        console.error('Error request:', error.request);
        errorMessage = 'No response from server. Please check your connection.';
      } else {
        // Something happened in setting up the request that triggered an Error
        console.error('Error message:', error.message);
        errorMessage = error.message || errorMessage;
      }
      
      setError(errorMessage);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check if abstract word count is at least 300
    const abstractWords = formData.abstract.trim().split(/\s+/).filter(word => word.length > 0);
    if (abstractWords.length < 300) {
      alert('Abstract must contain at least 300 words');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      // Check if we have authentication token
      if (!token) {
        alert('Authentication required. Please login again.');
        return;
      }
      
      let response;
      if (formData.id) {
        response = await axios.put(`http://localhost:5000/api/ideas/${formData.id}`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } else {
        response = await axios.post('http://localhost:5000/api/ideas', formData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      if (response.data.success) {
        // Reset form and show success message
        setFormData({ id: null, title: '', abstract: '', domain: '', faculty_name: '' });
        setWordCount(0);
        fetchIdeas();
        setShowForm(false);
        setShowIdeas(true);
        alert(response.data.message || 'Idea submitted successfully!');
      } else {
        alert(response.data.message || 'Failed to submit idea');
      }
    } catch (error) {
      console.error('Error submitting the form:', error);
      
      // Handle 401 Unauthorized error
      if (error.response?.status === 401) {
        alert('Session expired. Please login again.');
        // Clear authentication data and redirect
        localStorage.removeItem('token');
        localStorage.removeItem('facultyId');
        localStorage.removeItem('facultyName');
        localStorage.removeItem('facultyEmail');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        window.location.href = '/login';
        return;
      }
      
      alert(error.response?.data?.message || 'Error submitting idea. Please try again.');
    }
  };

  // Handle editing an idea
  const handleEdit = (idea) => {
    setFormData(idea);
    setShowForm(true);
    setShowIdeas(false);
  };

  // Handle delete button click
  const handleDeleteClick = (idea) => {
    setIdeaToDelete(idea);
    setShowDeleteConfirm(true);
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (ideaToDelete) {
      try {
        const token = localStorage.getItem('token');
        
        // Check if we have authentication token
        if (!token) {
          alert('Authentication required. Please login again.');
          return;
        }
        
        await axios.delete(`http://localhost:5000/api/ideas/${ideaToDelete.id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        fetchIdeas();
        setShowDeleteConfirm(false);
        setIdeaToDelete(null);
      } catch (error) {
        console.error('Error deleting the idea:', error);
        
        // Handle 401 Unauthorized error
        if (error.response?.status === 401) {
          alert('Session expired. Please login again.');
          // Clear authentication data and redirect
          localStorage.removeItem('token');
          localStorage.removeItem('facultyId');
          localStorage.removeItem('facultyName');
          localStorage.removeItem('facultyEmail');
          localStorage.removeItem('userRole');
          localStorage.removeItem('userName');
          window.location.href = '/login';
          return;
        }
        
        alert('Error deleting idea. Please try again.');
      }
    }
  };

  // Handle cancel delete
  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setIdeaToDelete(null);
  };

  // Show abstract details in a popup
  const handleAbstractClick = (abstract) => {
    setSelectedAbstract(abstract);
    setShowAbstractPopup(true);
  };

  // Truncate the abstract for preview (avoid mid-word cuts)
  const truncateAbstract = (text, maxLength = 150) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substr(0, maxLength);
    return truncated.substr(0, truncated.lastIndexOf(" ")) + '...';
  };

  // Fetch assigned projects
  const fetchAssignedProjects = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const facultyId = localStorage.getItem('facultyId');
      
      // Check if we have the required authentication data
      if (!token || !facultyId) {
        console.error('Missing authentication data');
        setError('Authentication required. Please login again.');
        setLoading(false);
        return;
      }
      
      // Fetch both mini and major projects
      const [miniProjectsResponse, majorProjectsResponse] = await Promise.all([
        axios.get(
          `http://localhost:5000/faculty-projects/${facultyId}?type=miniproject`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        ),
        axios.get(
          `http://localhost:5000/faculty-projects/${facultyId}?type=majorproject`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
      ]);

      // Combine both types of projects
      const allProjects = [
        ...(miniProjectsResponse.data.data || []),
        ...(majorProjectsResponse.data.data || [])
      ];
      
      console.log('Assigned projects:', allProjects); // Debug log
      setAssignedProjects(allProjects);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching assigned projects:', err);
      
      // Handle 401 Unauthorized error
      if (err.response?.status === 401) {
        console.log('401 Unauthorized - clearing authentication data');
        // Clear authentication data
        localStorage.removeItem('token');
        localStorage.removeItem('facultyId');
        localStorage.removeItem('facultyName');
        localStorage.removeItem('facultyEmail');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        
        // Show error message
        setError('Session expired. Please login again.');
        
        // Redirect to login page after a short delay
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else {
        setError('Failed to fetch assigned projects.');
      }
      setLoading(false);
    }
  };

  // Check if faculty is logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    const userName = localStorage.getItem('userName');
    
    // Log faculty ID on component mount
    console.log('Faculty ID from localStorage:', localStorage.getItem('facultyId'));
    
    // If faculty is logged in, pre-fill the faculty_name field
    if (token && userRole === 'faculty' && userName) {
      setFormData(prev => ({
        ...prev,
        faculty_name: userName
      }));
    }
    
    // Fetch ideas when component mounts
    fetchIdeas();
    fetchAssignedProjects();
  }, []);

  const downloadAssignedProjectsExcel = () => {
    if (assignedProjects.length === 0) {
      alert('No assigned projects to download');
      return;
    }

    // Prepare data for Excel
    const excelData = assignedProjects.map(project => ({
      'Project ID': project.id,
      'Project Title': project.title,
      'Student Name': project.student_name,
      'Enrollment Number': project.enrollment_number,
      'Student Email': project.student_email || 'Not provided',
      'Department': project.department || 'Not provided',
      'Project Type': project.type === 'miniproject' ? 'Mini Project' : 'Major Project',
      'Technologies': project.technologies || project.technology || 'Not specified',
      'Description': project.description || project.abstraction,
      'Status': project.status,
      'Feedback': project.feedback || 'No feedback',
      'Assigned Date': project.assigned_date || 'Not specified',
      'Current Phase': project.current_phase || 'Not started',
      'Last Updated': project.last_updated || 'Not available',
      'Next Milestone': project.next_milestone || 'Not set'
    }));

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const columnWidths = [
      { wch: 10 }, // Project ID
      { wch: 30 }, // Project Title
      { wch: 20 }, // Student Name
      { wch: 15 }, // Enrollment Number
      { wch: 25 }, // Student Email
      { wch: 15 }, // Department
      { wch: 15 }, // Project Type
      { wch: 20 }, // Technologies
      { wch: 40 }, // Description
      { wch: 12 }, // Status
      { wch: 30 }, // Feedback
      { wch: 15 }, // Assigned Date
      { wch: 15 }, // Current Phase
      { wch: 15 }, // Last Updated
      { wch: 20 }  // Next Milestone
    ];
    worksheet['!cols'] = columnWidths;

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Assigned Projects');

    // Generate filename
    const fileName = `Assigned_Projects_${new Date().toISOString().split('T')[0]}.xlsx`;

    // Save file
    XLSX.writeFile(workbook, fileName);
    
    alert('Excel file downloaded successfully!');
  };

  // Add this function to handle sending messages
  const handleSendMessage = async () => {
    if (!messageText.trim()) {
      setError('Please enter a message');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication token not found. Please log in again.');
        return;
      }

      // Debug logging
      console.log('Sending message with data:', {
        receiver_id: selectedStudent.student_id,
        project_id: selectedStudent.id,
        message: messageText.trim()
      });

      const response = await axios.post(
        'http://localhost:5000/api/messages',
        {
          receiver_id: selectedStudent.student_id,
          project_id: selectedStudent.id,
          message: messageText.trim()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setMessageText('');
        setShowMessageModal(false);
        setSelectedStudent(null);
        alert('Message sent successfully!');
      } else {
        setError(response.data.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      console.error('Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        headers: error.response?.headers
      });
      setError(error.response?.data?.message || 'Failed to send message. Please try again.');
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Faculty Dashboard</h1>
          <div className="faculty-info">
            <span><strong>Name:</strong> {facultyName}</span>
            <span><strong>Email:</strong> {facultyEmail}</span>
          </div>
          <div className="header-buttons">
            <button 
              className="btn primary" 
              onClick={() => { 
                setShowForm(true); 
                setShowIdeas(false);
                setShowAssignedProjects(false);
              }}
            >
              Submit Idea
            </button>
            <button 
              className="btn secondary" 
              onClick={() => { 
                setShowIdeas(true); 
                setShowForm(false);
                setShowAssignedProjects(false);
                fetchIdeas();
              }}
            >
              View Ideas
            </button>
            <button 
              className="btn secondary" 
              onClick={() => { 
                setShowAssignedProjects(true);
                setShowIdeas(false);
                setShowForm(false);
                fetchAssignedProjects();
              }}
            >
              My Assigned Projects
            </button>
          </div>
        </div>
      </header>

      {/* Assigned Projects Section */}
      {showAssignedProjects && (
        <div className="assigned-projects-section">
          <div className="section-header">
            <h2 className="section-title">My Assigned Projects</h2>
            <button 
              className="download-btn"
              onClick={downloadAssignedProjectsExcel}
              title="Download as Excel"
            >
              <i className="fas fa-download"></i> Download Records
            </button>
          </div>
          {loading ? (
            <p>Loading assigned projects...</p>
          ) : error ? (
            <p className="error-message">{error}</p>
          ) : assignedProjects.length === 0 ? (
            <p className="no-projects-message">No projects assigned to you yet.</p>
          ) : (
            <div className="projects-table-container">
              <table className="projects-table">
                <thead>
                  <tr>
                    <th>Project Title</th>
                    <th>Student Name</th>
                    <th>Enrollment</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Project Type</th>
                    <th>Technologies</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedProjects.map(project => (
                    <tr key={project.id} className="project-row">
                      <td>
                        <div className="project-title-cell">
                          <strong>{project.title}</strong>
                          <div className="project-description">
                            {project.description || project.abstraction}
                          </div>
                          {project.feedback && (
                            <div className="feedback-section">
                              <strong>Feedback:</strong> {project.feedback}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>{project.student_name}</td>
                      <td>{project.enrollment_number}</td>
                      <td>{project.student_email || 'Not provided'}</td>
                      <td>{project.department || 'Not provided'}</td>
                      <td>{project.type === 'miniproject' ? 'Mini Project' : 'Major Project'}</td>
                      <td>{project.technologies || project.technology || 'Not specified'}</td>
                      <td>
                        <span className={`status-badge ${project.status}`}>
                          {project.status}
                        </span>
                      </td>
                                             <td>
                         <div className="project-actions">
                           <button 
                             className="send-message-btn"
                             onClick={() => {
                               setSelectedStudent(project);
                               setShowMessageModal(true);
                             }}
                           >
                             <i className="fas fa-envelope"></i> Send Message to Student
                           </button>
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

      <main className="dashboard-main">
        {/* Form for submitting/editing ideas */}
        {showForm && (
          <div className="form-overlay">
            <div className="form-container">
              <div className="form-header">
                <h2>{formData.id ? 'Edit Research Idea' : 'Submit New Research Idea'}</h2>
                <button className="close-btn" onClick={() => setShowForm(false)}>
                  ×
                </button>
              </div>
              <form className="idea-form" onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="title">Research Title</label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    placeholder="Enter the title of your research"
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="abstract">Abstract</label>
                  <textarea
                    id="abstract"
                    name="abstract"
                    placeholder="Enter a detailed abstract (minimum 300 words)"
                    value={formData.abstract}
                    onChange={handleChange}
                    required
                    rows="6"
                    className={wordCount < 300 ? 'word-limit-warning' : ''}
                  />
                  <div className="word-count">
                    Word count: <span className={wordCount < 300 ? 'word-limit' : ''}>{wordCount}</span>/300
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="domain">Research Domain</label>
                  <select
                    id="domain"
                    name="domain"
                    value={formData.domain}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a domain</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Biology">Biology</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="faculty_name">Faculty Name</label>
                  <input
                    type="text"
                    id="faculty_name"
                    name="faculty_name"
                    placeholder="Enter your full name"
                    value={formData.faculty_name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-actions">
                  <button type="button" className="btn secondary" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn primary" disabled={wordCount < 300}>
                    {formData.id ? 'Update Idea' : 'Submit Idea'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* List of ideas */}
        {showIdeas && (
          <div className="ideas-container">
            <table className="idea-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Abstract</th>
                  <th>Domain</th>
                  <th>Faculty Name</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {ideas.map((idea) => (
                  <tr key={idea.id}>
                    <td>{idea.title}</td>
                    <td
                      className="abstract-cell clickable"
                      onClick={() => handleAbstractClick(idea.abstract)}
                    >
                      {truncateAbstract(idea.abstract)}
                    </td>
                    <td>{idea.domain}</td>
                    <td>{idea.faculty_name}</td>
                    <td className="actions-cell">
                      <button onClick={() => handleEdit(idea)} className="icon-btn edit">
                        <FiEdit />
                      </button>
                      <button onClick={() => handleDeleteClick(idea)} className="icon-btn delete">
                        <FiTrash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Delete Confirmation Popup */}
        {showDeleteConfirm && (
          <div className="delete-popup-overlay" onClick={handleDeleteCancel}>
            <div className="delete-popup" onClick={e => e.stopPropagation()}>
              <div className="delete-popup-header">
                <h3>Confirm Deletion</h3>
                <button className="close-btn" onClick={handleDeleteCancel}>
                  <FiX />
                </button>
              </div>
              <div className="delete-popup-content">
                <p>Are you sure you want to delete this research idea?</p>
                <p className="delete-idea-title">{ideaToDelete?.title}</p>
                <div className="delete-popup-actions">
                  <button className="btn secondary" onClick={handleDeleteCancel}>
                    Cancel
                  </button>
                  <button className="btn danger" onClick={handleDeleteConfirm}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Abstract Details Popup */}
        {showAbstractPopup && (
          <div className="abstract-popup-overlay" onClick={() => setShowAbstractPopup(false)}>
            <div className="abstract-popup" onClick={e => e.stopPropagation()}>
              <div className="abstract-popup-header">
                <h3>Abstract Details</h3>
                <button className="close-btn" onClick={() => setShowAbstractPopup(false)}>
                  <FiX />
                </button>
              </div>
              <div className="abstract-popup-content">
                <p>{selectedAbstract}</p>
              </div>
            </div>
          </div>
        )}

        {/* Message Modal */}
        {showMessageModal && selectedStudent && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3>Send Message to Student</h3>
              {error && <p className="error-message">{error}</p>}
              <div className="form-group">
                <label>Student: {selectedStudent.student_name}</label>
                <textarea
                  value={messageText}
                  onChange={(e) => {
                    setMessageText(e.target.value);
                    setError(''); // Clear error when user types
                  }}
                  placeholder="Type your message here..."
                  rows="4"
                  className="message-textarea"
                />
              </div>
              <div className="modal-actions">
                <button 
                  className="send-btn"
                  onClick={handleSendMessage}
                >
                  Send Message
                </button>
                <button 
                  className="cancel-btn"
                  onClick={() => {
                    setShowMessageModal(false);
                    setMessageText('');
                    setSelectedStudent(null);
                    setError(''); // Clear error when closing modal
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AllFacultyDashboard;
