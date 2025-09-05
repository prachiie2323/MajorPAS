import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ScheduleCalendar.css';

const ScheduleCalendar = ({ projectType }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [schedules, setSchedules] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [dateSchedules, setDateSchedules] = useState([]);

    // Fetch schedules for the current month
    useEffect(() => {
        fetchMonthSchedules();
    }, [currentDate, projectType]);

    const fetchMonthSchedules = async () => {
        try {
            setLoading(true);
            const year = currentDate.getFullYear();
            const month = (currentDate.getMonth() + 1).toString().padStart(2, '0'); // Month is 0-indexed
            
            const response = await axios.get(`http://localhost:5000/schedules/month?year=${year}&month=${month}&type=${projectType}`);
            
            if (response.data.success) {
                setSchedules(response.data.data);
            } else {
                setError('Failed to fetch schedules');
            }
        } catch (err) {
            console.error('Error fetching schedules:', err);
            setError('Error loading schedules. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Get days in month
    const getDaysInMonth = (date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    // Get day of week for first day of month (0 = Sunday, 6 = Saturday)
    const getFirstDayOfMonth = (date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    // Format date for display
    const formatDate = (date) => {
        return new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(date);
    };

    // Navigate to previous month
    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    // Navigate to next month
    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    // Handle date click to show details
    const handleDateClick = (day) => {
        // Find schedules for selected day, if any
        const daySchedules = schedules[day] || [];
        setDateSchedules(daySchedules);
        
        // Create a new date object for the selected day
        const selectedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        setSelectedDate(selectedDate);
        
        // Show details modal
        setShowDetailsModal(true);
    };

    // Format time from 24h to 12h format
    const formatTime = (timeString) => {
        const [hours, minutes] = timeString.split(':');
        let h = parseInt(hours);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12; // Convert to 12h format
        return `${h}:${minutes} ${ampm}`;
    };

    // Render calendar
    const renderCalendar = () => {
        const days = [];
        const daysInMonth = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        
        // Add empty cells for days before the first day of month
        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
        }
        
        // Add days of month
        for (let day = 1; day <= daysInMonth; day++) {
            const hasSchedule = schedules[day] && schedules[day].length > 0;
            const isToday = 
                new Date().getDate() === day && 
                new Date().getMonth() === currentDate.getMonth() && 
                new Date().getFullYear() === currentDate.getFullYear();
            
            days.push(
                <div 
                    key={`day-${day}`} 
                    className={`calendar-day ${hasSchedule ? 'has-schedule' : ''} ${isToday ? 'today' : ''}`}
                    onClick={() => handleDateClick(day)}
                >
                    <span className="day-number">{day}</span>
                    {hasSchedule && (
                        <div className="schedule-indicators">
                            {schedules[day].length > 1 
                                ? <span className="schedule-count">{schedules[day].length} events</span>
                                : <span className="schedule-title">{schedules[day][0].title}</span>
                            }
                        </div>
                    )}
                </div>
            );
        }
        
        return days;
    };

    return (
        <div className="schedule-calendar-container">
            <div className="calendar-header">
                <h2>{projectType === 'miniproject' ? 'Mini Project' : 'Major Project'} Schedule</h2>
                <div className="calendar-controls">
                    <button onClick={prevMonth} className="month-nav-btn">
                        <i className="fas fa-chevron-left"></i>
                    </button>
                    <h3>{new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long' }).format(currentDate)}</h3>
                    <button onClick={nextMonth} className="month-nav-btn">
                        <i className="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>
            
            <div className="calendar-weekdays">
                <div>Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
            </div>
            
            {loading ? (
                <div className="loading-message">Loading schedules...</div>
            ) : error ? (
                <div className="error-message">{error}</div>
            ) : (
                <div className="calendar-days-grid">
                    {renderCalendar()}
                </div>
            )}
            
            {/* Schedule Details Modal */}
            {showDetailsModal && (
                <div className="schedule-details-overlay">
                    <div className="schedule-details-modal">
                        <div className="details-header">
                            <h3>{formatDate(selectedDate)}</h3>
                            <button 
                                className="close-modal-btn"
                                onClick={() => setShowDetailsModal(false)}
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <div className="details-content">
                            {dateSchedules.length === 0 ? (
                                <div className="no-schedules">
                                    <i className="fas fa-calendar-times"></i>
                                    <p>No events scheduled for this date.</p>
                                </div>
                            ) : (
                                <div className="schedule-events-list">
                                    {dateSchedules.map((schedule) => (
                                        <div className="schedule-event-card" key={schedule.id}>
                                            <div className="event-title">
                                                <i className="fas fa-calendar-check"></i>
                                                <h4>{schedule.title}</h4>
                                            </div>
                                            <div className="event-time">
                                                <i className="fas fa-clock"></i>
                                                <span>{formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}</span>
                                            </div>
                                            {schedule.description && (
                                                <div className="event-description">
                                                    <p>{schedule.description}</p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="details-footer">
                            <button 
                                className="back-to-calendar-btn"
                                onClick={() => setShowDetailsModal(false)}
                            >
                                <i className="fas fa-arrow-left"></i> Back to Calendar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ScheduleCalendar; 