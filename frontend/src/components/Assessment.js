import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Assessment.css';

const Assessment = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [facultyName, setFacultyName] = useState('');
  const [assessments, setAssessments] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('assessmentToken');
    const facultyId = localStorage.getItem('assessmentFacultyId');
    const name = localStorage.getItem('assessmentFacultyName');

    if (!token || !facultyId) {
      navigate('/');
      return;
    }

    setFacultyName(name);
    fetchProjects(token);
  }, [navigate]);

  const fetchProjects = async (token) => {
    try {
      const response = await axios.get('http://localhost:5000/projects/assessment', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setProjects(response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem('assessmentToken');
        localStorage.removeItem('assessmentFacultyId');
        localStorage.removeItem('assessmentFacultyName');
        navigate('/');
      } else {
        setError('Failed to fetch projects');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAssessmentChange = (projectId, field, value) => {
    setAssessments(prev => ({
      ...prev,
      [projectId]: {
        ...prev[projectId],
        [field]: value
      }
    }));
  };

  const handleSubmitAssessment = async (projectId) => {
    const token = localStorage.getItem('assessmentToken');
    const assessment = assessments[projectId];

    if (!assessment || !assessment.marks || !assessment.feedback) {
      setError('Please provide both marks and feedback');
      return;
    }

    if (assessment.marks < 0 || assessment.marks > 100) {
      setError('Marks must be between 0 and 100');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await axios.post(`http://localhost:5000/assessment/${projectId}`, {
        marks: parseInt(assessment.marks),
        feedback: assessment.feedback,
        assessment_date: new Date().toISOString()
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      setSuccessMessage(`Assessment submitted successfully for project: ${projects.find(p => p.id === projectId)?.title}`);
      
      // Clear the assessment form
      setAssessments(prev => {
        const newAssessments = { ...prev };
        delete newAssessments[projectId];
        return newAssessments;
      });

      // Refresh projects to show updated status
      fetchProjects(token);

      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem('assessmentToken');
        localStorage.removeItem('assessmentFacultyId');
        localStorage.removeItem('assessmentFacultyName');
        navigate('/');
      } else {
        setError('Failed to submit assessment');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('assessmentToken');
    localStorage.removeItem('assessmentFacultyId');
    localStorage.removeItem('assessmentFacultyName');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="assessment-container">
        <div className="loading">Loading projects...</div>
      </div>
    );
  }

  return (
    <div className="assessment-container">
      <header className="assessment-header">
        <div className="header-content">
          <h1>Project Assessment Dashboard</h1>
          <div className="faculty-info">
            <span>Welcome, {facultyName}</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
        </div>
      </header>

      <div className="assessment-content">
        {error && <div className="error-message">{error}</div>}
        {successMessage && <div className="success-message">{successMessage}</div>}

        <div className="projects-section">
          <h2>Student Projects for Assessment</h2>
          {projects.length === 0 ? (
            <div className="no-projects">
              <p>No projects available for assessment at this time.</p>
            </div>
          ) : (
            <div className="projects-grid">
              {projects.map(project => (
                <div key={project.id} className="project-card">
                  <div className="project-header">
                    <h3>{project.title}</h3>
                    <span className={`status ${project.status}`}>{project.status}</span>
                  </div>
                  
                  <div className="project-details">
                    <div className="detail-row">
                      <strong>Student:</strong> {project.student_name || 'N/A'}
                    </div>
                    <div className="detail-row">
                      <strong>Enrollment:</strong> {project.enrollment_number || 'N/A'}
                    </div>
                    <div className="detail-row">
                      <strong>Email:</strong> {project.student_email || 'N/A'}
                    </div>
                    <div className="detail-row">
                      <strong>Domain:</strong> {project.domain || 'N/A'}
                    </div>
                    <div className="detail-row">
                      <strong>Technology:</strong> {project.technology || 'N/A'}
                    </div>
                    <div className="detail-row">
                      <strong>Abstract:</strong>
                      <p className="abstract">{project.abstraction || 'No abstract provided'}</p>
                    </div>
                    <div className="detail-row">
                      <strong>Submission Date:</strong> {new Date(project.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="assessment-form">
                    <h4>Assessment</h4>
                    <div className="form-group">
                      <label htmlFor={`marks-${project.id}`}>Marks (0-100):</label>
                      <input
                        type="number"
                        id={`marks-${project.id}`}
                        min="0"
                        max="100"
                        value={assessments[project.id]?.marks || ''}
                        onChange={(e) => handleAssessmentChange(project.id, 'marks', e.target.value)}
                        placeholder="Enter marks"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor={`feedback-${project.id}`}>Feedback:</label>
                      <textarea
                        id={`feedback-${project.id}`}
                        value={assessments[project.id]?.feedback || ''}
                        onChange={(e) => handleAssessmentChange(project.id, 'feedback', e.target.value)}
                        placeholder="Provide detailed feedback"
                        rows="4"
                      />
                    </div>
                    <button
                      onClick={() => handleSubmitAssessment(project.id)}
                      disabled={submitting || !assessments[project.id]?.marks || !assessments[project.id]?.feedback}
                      className="submit-assessment-btn"
                    >
                      {submitting ? 'Submitting...' : 'Submit Assessment'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Assessment;
