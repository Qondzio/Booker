import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles/businessdashboard.css';
import type { DashboardData } from './types/types';
import NoImage from './assets/no-image.png'
import { ToastContainer, toast } from 'react-toastify';
import { Bounce } from "react-toastify/unstyled";
import ChangeAvatarIcon from './assets/change-avatar-icon.svg';

function BusinessDashboard() {
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState<DashboardData | null>(null);
    const [error, setError] = useState('');
    const [bookingInterval, setBookingInterval] = useState('30');
    const [savingInterval, setSavingInterval] = useState(false);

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
                setBookingInterval(String(data.booking_interval));
            } catch (error) {
                console.error('Error loading business dashboard:', error);
                setError('Something went wrong while loading your dashboard.');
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

    async function changeBusinessLogo(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
            toast.error('Only PNG, JPG and WEBP files are allowed.');
            e.target.value = '';
            return;
        }

        const formData = new FormData();
        formData.append('logo', file);

        try {
            const req = await fetch('/api/business/updateLogo', {
                method: 'PUT',
                credentials: 'include',
                body: formData
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || 'Could not update business logo.');
                return;
            }

            window.location.reload();
        } catch {
            toast.error('Something went wrong while uploading the logo.');
        }
    }

    async function updateBookingInterval(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSavingInterval(true);

        try {
            const req = await fetch('/api/business/bookingInterval', {
                method: 'PUT',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    bookingInterval: Number(bookingInterval)
                })
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || 'Could not update booking interval.');
                return;
            }

            toast.success('Booking interval updated successfully.');
        } catch {
            toast.error('Something went wrong.');
        } finally {
            setSavingInterval(false);
        }
    }

    return (
    <div className="business-dashboard">
        <div className="dashboard-header">
            <div className="dashboard-business-info">
                <div
                    className="dashboard-logo-container"
                    onClick={() => document.getElementById('business-logo-input')?.click()}
                >
                    <img
                        src={dashboard.logo_url || NoImage}
                        alt="Business logo"
                        className="dashboard-business-logo"
                    />

                    <img
                        src={ChangeAvatarIcon}
                        alt="Change logo"
                        className="dashboard-change-logo-icon"
                    />

                    <input
                        id="business-logo-input"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={changeBusinessLogo}
                        hidden
                    />
                </div>

                <div>
                    <h2 style={{textTransform: 'capitalize'}}>{dashboard.business_name}</h2>
                    <p>Welcome back to your business</p>
                </div>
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
                    <p className="dashboard-empty">No clients yet.</p>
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

        <section className="dashboard-section booking-interval-section">
            <h3>Booking interval</h3>

            <p>
                Choose how frequently clients can book appointment start times.
            </p>

            <form onSubmit={updateBookingInterval}>
                <select
                    value={bookingInterval}
                    onChange={(e) => setBookingInterval(e.target.value)}
                >
                    {[5, 10, 15, 30, 45, 60, 90, 120].map(interval => (
                        <option key={interval} value={interval}>
                            {interval} minutes
                        </option>
                    ))}
                </select>

                <button type="submit" disabled={savingInterval}>
                    Save interval
                </button>
            </form>
        </section>

        <ToastContainer
            position="top-right"
            autoClose={4000}
            theme="colored"
            transition={Bounce}
        />
    </div>
);
}

export default BusinessDashboard;
