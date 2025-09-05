import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import './FacultyIdeasPage.css';

const FacultyIdeasPage = () => {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetchIdeas();
  }, []);

  const fetchIdeas = async () => {
    try {
      setLoading(true);
      console.log('Fetching faculty ideas...');
      const response = await axios.get('http://localhost:5000/api/ideas');
      console.log('API response:', response.data);
      setIdeas(response.data.data || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching faculty ideas:', err);
      let errorMessage = 'Failed to load faculty ideas. Please try again later.';
      
      if (err.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error('Error response data:', err.response.data);
        console.error('Error response status:', err.response.status);
        errorMessage = err.response.data?.message || errorMessage;
      } else if (err.request) {
        // The request was made but no response was received
        console.error('Error request:', err.request);
        errorMessage = 'No response from server. Please check your connection.';
      } else {
        // Something happened in setting up the request that triggered an Error
        console.error('Error message:', err.message);
        errorMessage = err.message || errorMessage;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Filter ideas based on search term and domain
  const filteredIdeas = ideas.filter(idea => {
    const matchesSearch = 
      idea.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (idea.abstract && idea.abstract.toLowerCase().includes(searchTerm.toLowerCase())) ||
      idea.faculty_name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDomain = selectedDomain === 'all' || idea.domain === selectedDomain;

    return matchesSearch && matchesDomain;
  });

  // Get unique domains for filter dropdown
  const domains = ['all', ...new Set(ideas.map(idea => idea.domain))].filter(Boolean);

  // Truncate text helper function
  const truncateText = (text, maxLength = 150) => {
    if (!text) return 'No content available';
    if (text.length <= maxLength) return text;
    return text.substr(0, maxLength) + '...';
  };

  const handleAdaptIdea = () => {
    // Always redirect to login page
    navigate('/login', { state: { returnTo: '/faculty-ideas', ideaId: selectedIdea.id } });
  };

  return (
    <div className="faculty-ideas-page">
      <header className="ideas-header">
        <div className="header-content">
          <h1>Faculty Research Ideas</h1>
          <div className="header-actions">
            <Link to="/" className="btn-back">Back to Home</Link>
            <button onClick={() => navigate('/login', { state: { returnTo: '/allfacultydashboard' } })} className="btn-submit-idea">Submit Your Idea</button>
          </div>
        </div>
      </header>

      <div className="ideas-container">
        <div className="filter-section">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search ideas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <i className="fas fa-search search-icon"></i>
          </div>

          <div className="domain-filter">
            <select 
              value={selectedDomain} 
              onChange={(e) => setSelectedDomain(e.target.value)}
            >
              <option value="all">All Domains</option>
              {domains.filter(domain => domain !== 'all').map((domain, index) => (
                <option key={index} value={domain}>{domain}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading ideas...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={fetchIdeas} className="retry-button">Try Again</button>
          </div>
        ) : filteredIdeas.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <i className="fas fa-lightbulb"></i>
            </div>
            <h3>No Ideas Found</h3>
            <p>There are no research ideas matching your criteria. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="ideas-grid">
            {filteredIdeas.map(idea => (
              <div className="idea-card" key={idea.id} onClick={() => setSelectedIdea(idea)}>
                <div className="idea-card-header">
                  <h3>{idea.title}</h3>
                  <span className="domain-badge">{idea.domain}</span>
                </div>
                <div className="idea-card-body">
                  <p className="abstract-preview">{truncateText(idea.abstract)}</p>
                </div>
                <div className="idea-card-footer">
                  <div className="faculty-info">
                    <i className="fas fa-user-tie"></i>
                    <span>{idea.faculty_name}</span>
                  </div>
                  <div className="idea-date">
                    <i className="fas fa-calendar-alt"></i>
                    <span>{idea.created_at ? new Date(idea.created_at).toLocaleDateString() : 'Date not available'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Idea Detail Modal */}
      {selectedIdea && (
        <div className="idea-modal-overlay" onClick={() => setSelectedIdea(null)}>
          <div className="idea-modal" onClick={e => e.stopPropagation()}>
            <div className="idea-modal-header">
              <h2>{selectedIdea.title}</h2>
              <button className="close-modal" onClick={() => setSelectedIdea(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="idea-modal-body">
              <div className="idea-meta">
                <div className="meta-item">
                  <strong>Domain:</strong> {selectedIdea.domain}
                </div>
                <div className="meta-item">
                  <strong>Faculty:</strong> {selectedIdea.faculty_name}
                </div>
                <div className="meta-item">
                  <strong>Date:</strong> {selectedIdea.created_at ? new Date(selectedIdea.created_at).toLocaleDateString() : 'Date not available'}
                </div>
              </div>
              <div className="idea-abstract">
                <h3>Abstract</h3>
                <p>{selectedIdea.abstract || 'No abstract available'}</p>
              </div>
              <div className="idea-modal-footer">
                <button onClick={handleAdaptIdea} className="adopt-idea-btn">
                  Adapt this Idea
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyIdeasPage;
