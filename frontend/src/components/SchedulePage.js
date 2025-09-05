import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import ScheduleCalendar from './ScheduleCalendar';
import './SchedulePage.css';

const SchedulePage = () => {
    const [activeTab, setActiveTab] = useState('mini');

    return (
        <div className="schedule-page-container">
            <div className="schedule-header">
                <h1>Project Schedules</h1>
                <div className="back-to-home">
                    <Link to="/" className="back-btn">
                        <i className="fas fa-arrow-left"></i> Back to Home
                    </Link>
                </div>
            </div>

            <div className="tabs-container">
                <div className="schedule-tabs">
                    <button 
                        className={`tab-btn ${activeTab === 'mini' ? 'active' : ''}`}
                        onClick={() => setActiveTab('mini')}
                    >
                        <i className="fas fa-calendar-alt"></i> Mini Project Schedule
                    </button>
                    <button 
                        className={`tab-btn ${activeTab === 'major' ? 'active' : ''}`}
                        onClick={() => setActiveTab('major')}
                    >
                        <i className="fas fa-calendar-alt"></i> Major Project Schedule
                    </button>
                </div>
            </div>

            <div className="schedule-tab-content">
                {activeTab === 'mini' ? (
                    <ScheduleCalendar projectType="miniproject" />
                ) : (
                    <ScheduleCalendar projectType="majorproject" />
                )}
            </div>

            <div className="schedule-footer">
                <p>Note: Click on any date to view detailed schedule information.</p>
                <p>These schedules are set by faculty coordinators and are subject to change.</p>
            </div>
        </div>
    );
};

export default SchedulePage; 