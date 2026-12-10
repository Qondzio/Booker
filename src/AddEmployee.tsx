
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { Bounce } from 'react-toastify/unstyled';
import './styles/add-employee.css';

type WorkingDay = {
    dayOfWeek: number;
    label: string;
    enabled: boolean;
    startTime: string;
    endTime: string;
};

function AddEmployee() {
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const [workingDays, setWorkingDays] = useState<WorkingDay[]>([
        { dayOfWeek: 1, label: 'Monday', enabled: false, startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 2, label: 'Tuesday', enabled: false, startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 3, label: 'Wednesday', enabled: false, startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 4, label: 'Thursday', enabled: false, startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 5, label: 'Friday', enabled: false, startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 6, label: 'Saturday', enabled: false, startTime: '09:00', endTime: '17:00' },
        { dayOfWeek: 0, label: 'Sunday', enabled: false, startTime: '09:00', endTime: '17:00' }
    ]);

    function updateWorkingDay(
        dayOfWeek: number,
        field: 'enabled' | 'startTime' | 'endTime',
        value: boolean | string
    ) {
        setWorkingDays(previous =>
            previous.map(day =>
                day.dayOfWeek === dayOfWeek
                    ? { ...day, [field]: value }
                    : day
            )
        );
    }

    async function addEmployee(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!name.trim() || !email.trim()) {
            toast.error('Please fill in all fields.');
            return;
        }

        const selectedDays = workingDays.filter(day => day.enabled);

        if (selectedDays.length === 0) {
            toast.error('Please select at least one working day.');
            return;
        }

        if (selectedDays.some(day => day.startTime >= day.endTime)) {
            toast.error('End time must be later than start time.');
            return;
        }

        setLoading(true);

        try {
            const req = await fetch('/api/business/add-employee', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    workingHours: selectedDays.map(day => ({
                        dayOfWeek: day.dayOfWeek,
                        startTime: day.startTime,
                        endTime: day.endTime
                    }))
                })
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not add employee.');
                return;
            }

            toast.success('Employee added successfully.');
            navigate('/business/employees');
        } catch {
            toast.error('Something went wrong.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="add-employee">
            <div className="add-employee-content">
                <h2>Add employee</h2>
                <p>Add an employee and set their working schedule.</p>

                <form onSubmit={addEmployee}>
                    <label htmlFor="employee-name">Employee name</label>
                    <input
                        id="employee-name"
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Enter employee name"
                        required
                    />

                    <label htmlFor="employee-email">Email address</label>
                    <input
                        id="employee-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Enter employee email"
                        required
                    />

                    <div className="working-hours-section">
                        <h3>Working hours</h3>
                        <p>Select the employee's working days and hours.</p>

                        <div className="working-days">
                            {workingDays.map(day => (
                                <div className="working-day" key={day.dayOfWeek}>
                                    <label className="working-day-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={day.enabled}
                                            onChange={e =>
                                                updateWorkingDay(
                                                    day.dayOfWeek,
                                                    'enabled',
                                                    e.target.checked
                                                )
                                            }
                                        />
                                        <span>{day.label}</span>
                                    </label>

                                    {day.enabled && (
                                        <div className="working-day-times">
                                            <input
                                                type="time"
                                                value={day.startTime}
                                                onChange={e =>
                                                    updateWorkingDay(
                                                        day.dayOfWeek,
                                                        'startTime',
                                                        e.target.value
                                                    )
                                                }
                                                required
                                            />

                                            <span>to</span>

                                            <input
                                                type="time"
                                                value={day.endTime}
                                                onChange={e =>
                                                    updateWorkingDay(
                                                        day.dayOfWeek,
                                                        'endTime',
                                                        e.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="add-employee-actions">
                        <button
                            type="button"
                            className="cancel-employee-button"
                            onClick={() => navigate('/business/dashboard')}
                        >
                            Cancel
                        </button>

                        <button type="submit" disabled={loading}>
                            + Add employee
                        </button>
                    </div>
                </form>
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

export default AddEmployee;
