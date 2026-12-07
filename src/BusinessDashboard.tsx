import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles/businessdashboard.css';
import type { DashboardData } from './types/types';

function BusinessDashboard() {
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function getDashboardData() {
            try {
                const req = await fetch('/api/business/dashboard', {
                    credentials: 'include'
                });

                if (req.status === 401) {
                    navigate('/login');
                    return;
                }

                const data = await req.json();

                if (!req.ok) {
                    setError(data.message || 'Could not load dashboard.');
                    return;
                }

                setDashboard(data);
            } catch (error) {
                console.error('Error loading business dashboard:', error);
                setError('Something went wrong while loading your dashboard.');
            } finally {
                setLoading(false);
            }
        }

        getDashboardData();
    }, [navigate]);

    function formatDate(date: string) {
        return new Date(date).toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    function formatTime(date: string) {
        return new Date(date).toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    if (error || !dashboard) {
        return (
            <div className="business-dashboard-error">
                {error || 'Dashboard data is unavailable.'}
            </div>
        );
    }

    return (
    <>
        {!loading && dashboard && (
            <div className="business-dashboard">
                <div className="dashboard-header">
                    <div>
                        <h2>Business dashboard</h2>
                        <p>Welcome back to your business</p>
                    </div>
                </div>

                <div className="dashboard-stats">
                    <div className="stat-card">
                        <p>Today's appointments</p>
                        <h3>{dashboard.todays_appointments}</h3>
                    </div>

                    <div className="stat-card">
                        <p>Upcoming appointments</p>
                        <h3>{dashboard.upcoming_appointments}</h3>
                    </div>

                    <div className="stat-card">
                        <p>Total clients</p>
                        <h3>{dashboard.total_clients}</h3>
                    </div>
                </div>

                <div className="dashboard-main">
                    <section className="dashboard-section appointments-section">
                        <div className="dashboard-section-header">
                            <h3>Upcoming appointments</h3>
                            <button onClick={() => navigate('/business/appointments')}>
                                View all
                            </button>
                        </div>

                        {dashboard.appointments.length === 0 ? (
                            <p className="dashboard-empty">
                                You don't have any upcoming appointments.
                            </p>
                        ) : (
                            <div className="appointments-list">
                                {dashboard.appointments.map(appointment => (
                                    <div className="appointment-card" key={appointment.id}>
                                        <div className="appointment-date">
                                            <strong>{formatTime(appointment.start_time)}</strong>
                                            <span>{formatDate(appointment.start_time)}</span>
                                        </div>

                                        <div className="appointment-details">
                                            <strong>{appointment.client_name}</strong>
                                            <span>{appointment.client_email}</span>
                                            <span>Service: {appointment.service_name}</span>
                                            <span>Employee: {appointment.employee_name}</span>
                                        </div>

                                        <span className={`appointment-status ${appointment.status.toLowerCase()}`}>
                                            {appointment.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="dashboard-section clients-section">
                        <div className="dashboard-section-header">
                            <h3>Recent clients</h3>
                        </div>

                        {dashboard.recent_clients.length === 0 ? (
                            <p className="dashboard-empty">
                                No clients yet.
                            </p>
                        ) : (
                            <div className="clients-list">
                                {dashboard.recent_clients.map(client => (
                                    <div className="client-card" key={client.id}>
                                        <div className="client-avatar">
                                            {client.name.charAt(0).toUpperCase()}
                                        </div>

                                        <div className="client-details">
                                            <strong>{client.name}</strong>
                                            <span>{client.email}</span>
                                            <span>
                                                Last appointment: {formatDate(client.last_appointment)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                <section className="dashboard-section quick-actions">
                    <h3>Manage your business</h3>

                    <div className="quick-actions-buttons">
                        <button onClick={() => navigate('/business/employees')}>
                            Manage employees
                        </button>

                        <button onClick={() => navigate('/business/services')}>
                            Manage services
                        </button>

                        <button onClick={() => navigate('/business/working-hours')}>
                            Working hours
                        </button>
                    </div>
                </section>
            </div>
        )}
    </>
);
}

export default BusinessDashboard;
