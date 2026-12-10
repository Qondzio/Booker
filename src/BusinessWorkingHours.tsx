
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { Bounce } from 'react-toastify/unstyled';
import './styles/business-working-hours.css';

type WorkingDay = {
    dayOfWeek: number;
    dayName: string;
    isOpen: boolean;
    openTime: string;
    closeTime: string;
};

type WorkingHoursResponse = {
    workingHours: {
        dayOfWeek: number;
        isOpen: boolean;
        openTime: string | null;
        closeTime: string | null;
    }[];
};

const defaultDays: WorkingDay[] = [
    { dayOfWeek: 1, dayName: 'Monday', isOpen: true, openTime: '09:00', closeTime: '17:00' },
    { dayOfWeek: 2, dayName: 'Tuesday', isOpen: true, openTime: '09:00', closeTime: '17:00' },
    { dayOfWeek: 3, dayName: 'Wednesday', isOpen: true, openTime: '09:00', closeTime: '17:00' },
    { dayOfWeek: 4, dayName: 'Thursday', isOpen: true, openTime: '09:00', closeTime: '17:00' },
    { dayOfWeek: 5, dayName: 'Friday', isOpen: true, openTime: '09:00', closeTime: '17:00' },
    { dayOfWeek: 6, dayName: 'Saturday', isOpen: false, openTime: '09:00', closeTime: '17:00' },
    { dayOfWeek: 0, dayName: 'Sunday', isOpen: false, openTime: '09:00', closeTime: '17:00' }
];

function BusinessWorkingHours() {
    const navigate = useNavigate();

    const [workingHours, setWorkingHours] = useState<WorkingDay[]>(defaultDays);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        getWorkingHours();
    }, []);

    async function getWorkingHours() {
        try {
            const req = await fetch('/api/business/working-hours', {
                credentials: 'include'
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not load working hours.');
                return;
            }

            const response = data as WorkingHoursResponse;

            setWorkingHours(
                defaultDays.map(day => {
                    const savedDay = response.workingHours.find(
                        item => item.dayOfWeek === day.dayOfWeek
                    );

                    if (!savedDay) return day;

                    return {
                        ...day,
                        isOpen: savedDay.isOpen,
                        openTime: savedDay.openTime?.slice(0, 5) || day.openTime,
                        closeTime: savedDay.closeTime?.slice(0, 5) || day.closeTime
                    };
                })
            );
        } catch {
            toast.error('Something went wrong while loading working hours.');
        } finally {
            setLoading(false);
        }
    }

    function updateDay(
        dayOfWeek: number,
        field: 'isOpen' | 'openTime' | 'closeTime',
        value: boolean | string
    ) {
        setWorkingHours(prev =>
            prev.map(day =>
                day.dayOfWeek === dayOfWeek
                    ? { ...day, [field]: value }
                    : day
            )
        );
    }

    async function saveWorkingHours(
        e: Parameters<NonNullable<React.ComponentProps<'form'>['onSubmit']>>[0]
    ) {
        e.preventDefault();

        for (const day of workingHours) {
            if (
                day.isOpen &&
                (!day.openTime || !day.closeTime || day.openTime >= day.closeTime)
            ) {
                toast.error(`Please check the opening and closing times for ${day.dayName}.`);
                return;
            }
        }

        setSaving(true);

        try {
            const req = await fetch('/api/business/working-hours', {
                method: 'PUT',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    workingHours: workingHours.map(day => ({
                        dayOfWeek: day.dayOfWeek,
                        isOpen: day.isOpen,
                        openTime: day.isOpen ? day.openTime : null,
                        closeTime: day.isOpen ? day.closeTime : null
                    }))
                })
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not save working hours.');
                return;
            }

            toast.success('Working hours updated successfully.');
        } catch {
            toast.error('Something went wrong while saving working hours.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="business-working-hours">
            <div className="business-working-hours-content">
                <h2>Working hours</h2>
                <p>Set the opening hours for your business.</p>

                {loading ? (
                    <p>Loading working hours...</p>
                ) : (
                    <form onSubmit={saveWorkingHours}>
                        <div className="working-hours-list">
                            {workingHours.map(day => (
                                <div className="working-hours-item" key={day.dayOfWeek}>
                                    <div className="working-hours-day">
                                        <h3>{day.dayName}</h3>

                                        <label className="working-hours-toggle">
                                            <input
                                                type="checkbox"
                                                checked={day.isOpen}
                                                onChange={e =>
                                                    updateDay(
                                                        day.dayOfWeek,
                                                        'isOpen',
                                                        e.target.checked
                                                    )
                                                }
                                            />
                                            <span>{day.isOpen ? 'Open' : 'Closed'}</span>
                                        </label>
                                    </div>

                                    {day.isOpen && (
                                        <div className="working-hours-times">
                                            <div>
                                                <label htmlFor={`open-${day.dayOfWeek}`}>
                                                    Opens
                                                </label>
                                                <input
                                                    id={`open-${day.dayOfWeek}`}
                                                    type="time"
                                                    value={day.openTime}
                                                    onChange={e =>
                                                        updateDay(
                                                            day.dayOfWeek,
                                                            'openTime',
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label htmlFor={`close-${day.dayOfWeek}`}>
                                                    Closes
                                                </label>
                                                <input
                                                    id={`close-${day.dayOfWeek}`}
                                                    type="time"
                                                    value={day.closeTime}
                                                    onChange={e =>
                                                        updateDay(
                                                            day.dayOfWeek,
                                                            'closeTime',
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <button
                            type="submit"
                            className="save-working-hours-button"
                            disabled={saving}
                        >
                            {saving ? 'Saving...' : 'Save working hours'}
                        </button>
                    </form>
                )}

                <button
                    type="button"
                    className="back-to-dashboard-button"
                    onClick={() => navigate('/business/dashboard')}
                >
                    Back to dashboard
                </button>
            </div>

            <ToastContainer
                position="top-right"
                autoClose={4000}
                theme="colored"
                transition={Bounce}
            />
        </div>
    );
}

export default BusinessWorkingHours;
