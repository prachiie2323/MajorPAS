import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Home.css";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { 
  faFacebook, 
  faWhatsapp, 
  faLinkedin, 
  faInstagram 
} from "@fortawesome/free-brands-svg-icons";
import { 
  faPhone, 
  faEnvelope, 
  faClipboardCheck, 
  faLightbulb, 
  faFileUpload,
  faUserGraduate,
  faArrowRight,
  faCalendarAlt,
  faGraduationCap
} from "@fortawesome/free-solid-svg-icons";

const Home = () => {
  const [showAssessmentModal, setShowAssessmentModal] = useState(false);
  const [assessmentEmail, setAssessmentEmail] = useState('');
  const [assessmentPassword, setAssessmentPassword] = useState('');
  const [assessmentError, setAssessmentError] = useState('');
  const [assessmentLoading, setAssessmentLoading] = useState(false);

  const handleAssessmentLogin = async (e) => {
    e.preventDefault();
    setAssessmentError('');
    setAssessmentLoading(true);

    try {
      const response = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: assessmentEmail,
          password: assessmentPassword,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success && (data.user.role === 'faculty' || data.user.role === 'hod')) {
        // Store faculty token for assessment
        localStorage.setItem('assessmentToken', data.token);
        localStorage.setItem('assessmentFacultyId', data.user.id);
        localStorage.setItem('assessmentFacultyName', data.user.name);
        setShowAssessmentModal(false);
        // Redirect to assessment page
        window.location.href = '/assessment';
      } else {
        if (data.message) {
          setAssessmentError(data.message);
        } else {
          setAssessmentError('Invalid credentials or faculty access required');
        }
      }
    } catch (error) {
      console.error('Assessment login error:', error);
      setAssessmentError('Login failed. Please try again.');
    } finally {
      setAssessmentLoading(false);
    }
  };

  return (
    <div className="home-container">
      <header className="navbar">
        <div className="logo-container">
          <img src="/SPSPM.png" alt="Logo" className="logo-img" />
          <h2 className="logo-text">Project Approval System</h2>
        </div>
        <nav>
          <Link to="/schedules" className="nav-btn btn-schedule">
            <FontAwesomeIcon icon={faCalendarAlt} /> Schedules
          </Link>
          <Link to="/login" className="nav-btn btn-outline">Login</Link>
          <Link to="/register" className="nav-btn btn-primary">Register</Link>
        </nav>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Streamline Your Project Approval Process</h1>
          <p className="hero-description">A modern platform for students and faculty to manage, review, and approve academic projects efficiently</p>
          <div className="button-container">
            <Link to="/register" className="btn btn-primary">Get Started <FontAwesomeIcon icon={faArrowRight} /></Link>
            <Link to="/login" className="btn btn-outline">Sign In</Link>
            <button 
              onClick={() => setShowAssessmentModal(true)} 
              className="btn btn-assessment"
            >
              <FontAwesomeIcon icon={faGraduationCap} /> Assessment
            </button>
          </div>
          <div className="faculty-ideas-button-container">
            <Link to="/faculty-ideas" className="faculty-ideas-btn">
              <FontAwesomeIcon icon={faLightbulb} className="ideas-icon" />
              <span>Browse Faculty Research Ideas</span>
              <FontAwesomeIcon icon={faArrowRight} className="arrow-icon" />
            </Link>
            <p className="ideas-note">Browse and explore faculty research ideas</p>
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat-box">
            <h3>200+</h3>
            <p>Projects</p>
          </div>
          <div className="stat-box">
            <h3>50+</h3>
            <p>Faculty</p>
          </div>
          <div className="stat-box">
            <h3>500+</h3>
            <p>Students</p>
          </div>
        </div>
      </section>

      <section className="features-section">
        <h2>Why Choose Our Platform?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <FontAwesomeIcon icon={faClipboardCheck} />
            </div>
            <h3>Project Approval</h3>
            <p>Streamlined submission and approval process for student projects</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <FontAwesomeIcon icon={faLightbulb} />
            </div>
            <h3>Faculty Ideas</h3>
            <p>Browse research ideas submitted by faculty members</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <FontAwesomeIcon icon={faFileUpload} />
            </div>
            <h3>File Management</h3>
            <p>Upload and manage project documents, presentations and reports</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <FontAwesomeIcon icon={faCalendarAlt} />
            </div>
            <h3>Project Schedules</h3>
            <p>Access important dates and deadlines for project presentations and submissions</p>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <h2>Ready to Get Started?</h2>
        <p>Join our platform today and take your academic projects to the next level</p>
        <div className="cta-buttons">
          <Link to="/register" className="btn btn-primary">Create Account</Link>
          <Link to="/schedules" className="btn btn-outline">
            <FontAwesomeIcon icon={faCalendarAlt} /> View Schedules
          </Link>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-content">
          <div className="footer-info">
            <h3>Contact Us</h3>
            <p>
              <FontAwesomeIcon icon={faPhone} className="contact-icon" /> 
              <span>02186-250146</span>
            </p>
            <p>
              <FontAwesomeIcon icon={faEnvelope} className="contact-icon" /> 
              <span>administrator@sknscoe.ac.in</span>
            </p>
            <p className="address">
              Gat No.664, SKN Sinhgad College Of Engineering, <br />
              A/P Korti, Pandharpur, Dist: Solapur [413304]
            </p>
          </div>
          <div className="footer-links">
            <h3>Quick Links</h3>
            <Link to="/">Home</Link>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
            <Link to="/schedules">Project Schedules</Link>
            <Link to="/faculty-ideas">Faculty Ideas</Link>
          </div>
          <div className="footer-social">
            <h3>Connect With Us</h3>
            <div className="social-icons">
              <a href="#" className="social-link">
                <FontAwesomeIcon icon={faFacebook} className="social-icon" />
              </a>
              <a href="#" className="social-link">
                <FontAwesomeIcon icon={faInstagram} className="social-icon" />
              </a>
              <a href="#" className="social-link">
                <FontAwesomeIcon icon={faLinkedin} className="social-icon" />
              </a>
              <a href="#" className="social-link">
                <FontAwesomeIcon icon={faWhatsapp} className="social-icon" />
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2023 SKN Sinhgad College Of Engineering, Pandharpur. All rights reserved.</p>
        </div>
      </footer>

      {/* Assessment Modal */}
      {showAssessmentModal && (
        <div className="modal-overlay">
          <div className="assessment-modal">
            <div className="modal-header">
              <h2>Faculty Assessment Login</h2>
              <button 
                className="close-btn" 
                onClick={() => setShowAssessmentModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAssessmentLogin} className="assessment-form">
              <div className="form-group">
                <label>Email:</label>
                <input
                  type="email"
                  value={assessmentEmail}
                  onChange={(e) => setAssessmentEmail(e.target.value)}
                  required
                  placeholder="Enter faculty email"
                />
              </div>
              <div className="form-group">
                <label>Password:</label>
                <input
                  type="password"
                  value={assessmentPassword}
                  onChange={(e) => setAssessmentPassword(e.target.value)}
                  required
                  placeholder="Enter password"
                />
              </div>
              {assessmentError && (
                <div className="error-message">{assessmentError}</div>
              )}
              <div className="modal-actions">
                <button 
                  type="button" 
                  onClick={() => setShowAssessmentModal(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={assessmentLoading}
                >
                  {assessmentLoading ? 'Logging in...' : 'Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
