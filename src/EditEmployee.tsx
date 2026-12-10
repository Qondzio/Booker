
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { Bounce } from 'react-toastify/unstyled';
import type { EmployeeWorkingDay, EditEmployeeResponse } from './types/types';
import './styles/add-employee.css';

function EditEmployee() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [services, setServices] = useState<EditEmployeeResponse['availableServices']>([]);
    const [selectedServices, setSelectedServices] = useState<string[]>([]);
    const [workingHours, setWorkingHours] = useState<EmployeeWorkingDay[]>([]);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        async function getEmployee() {
            try {
                const req = await fetch(`/api/business/employees/${id}`, {
                    credentials: 'include'
                });

                const data = await req.json();

                if (req.status === 401) {
                    navigate('/login');
                    return;
                }

                if (!req.ok) {
                    toast.error(data.message || 'Could not load employee.');
                    return;
                }

                const employeeData = data as EditEmployeeResponse;
                const employee = employeeData.employee;

                setName(employee.name);
                setEmail(employee.email);
                setServices(employeeData.availableServices);
                setSelectedServices(employee.services.map(service => service.id));

                setWorkingHours([
                    { dayOfWeek: 1, label: 'Monday', enabled: false, startTime: '09:00', endTime: '17:00' },
                    { dayOfWeek: 2, label: 'Tuesday', enabled: false, startTime: '09:00', endTime: '17:00' },
                    { dayOfWeek: 3, label: 'Wednesday', enabled: false, startTime: '09:00', endTime: '17:00' },
                    { dayOfWeek: 4, label: 'Thursday', enabled: false, startTime: '09:00', endTime: '17:00' },
                    { dayOfWeek: 5, label: 'Friday', enabled: false, startTime: '09:00', endTime: '17:00' },
                    { dayOfWeek: 6, label: 'Saturday', enabled: false, startTime: '09:00', endTime: '17:00' },
                    { dayOfWeek: 0, label: 'Sunday', enabled: false, startTime: '09:00', endTime: '17:00' }
                ].map(day => {
                    const savedDay = employee.workingHours.find(
                        workingDay => workingDay.dayOfWeek === day.dayOfWeek
                    );

                    return savedDay
                        ? {
                            ...day,
                            enabled: true,
                            startTime: savedDay.startTime,
                            endTime: savedDay.endTime
                        }
                        : day;
                }));
            } catch {
                toast.error('Something went wrong while loading employee.');
            }
        }

        if (id) {
            getEmployee();
        }
    }, [id, navigate]);

    function toggleService(serviceId: string) {
        setSelectedServices(prev =>
            prev.includes(serviceId)
                ? prev.filter(id => id !== serviceId)
                : [...prev, serviceId]
        );
    }

    function updateWorkingDay(
        dayOfWeek: number,
        field: 'enabled' | 'startTime' | 'endTime',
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

    async function updateEmployee(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!name.trim() || !email.trim()) {
            toast.error('Please fill in all fields.');
            return;
        }

        const selectedDays = workingHours.filter(day => day.enabled);

        if (selectedDays.length === 0) {
            toast.error('Please select at least one working day.');
            return;
        }

        if (selectedDays.some(day => day.startTime >= day.endTime)) {
            toast.error('End time must be later than start time.');
            return;
        }

        try {
            const req = await fetch(`/api/business/employees/${id}`, {
                method: 'PUT',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    serviceIds: selectedServices,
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
                toast.error(data.message || 'Could not update employee.');
                return;
            }

            toast.success('Employee updated successfully.');
            navigate('/business/employees');
        } catch {
            toast.error('Something went wrong.');
        }
    }

    async function removeEmployee() {
        if (!id) return;

        setDeleting(true);

        try {
            const req = await fetch(`/api/business/employees/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not remove employee.');
                return;
            }
            
            navigate('/business/employees');
        } catch {
            toast.error('Something went wrong while removing employee.');
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="add-employee">
            <div className="add-employee-content">
                <h2>Edit employee</h2>
                <p>Update employee details, services and working hours.</p>

                <form onSubmit={updateEmployee}>
                    <label htmlFor="employee-name">Employee name</label>
                    <input
                        id="employee-name"
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                    />

                    <label htmlFor="employee-email">Email address</label>
                    <input
                        id="employee-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />

                    <div className="working-hours-section">
                        <h3>Services</h3>

                        {services.length === 0 ? (
                            <p>No services have been added to your business.</p>
                        ) : (
                            services.map(service => (
                                <label className="service-option" key={service.id}>
                                    <input
                                        type="checkbox"
                                        checked={selectedServices.includes(service.id)}
                                        onChange={() => toggleService(service.id)}
                                    />
                                    {service.name}
                                </label>
                            ))
                        )}
                    </div>

                    <div className="working-hours-section">
                        <h3>Working hours</h3>

                        <div className="working-days">
                            {workingHours.map(day => (
                                <div className="working-day" key={day.dayOfWeek}>
                                    <label className="working-day-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={day.enabled}
                                            onChange={e =>
                                                updateWorkingDay(day.dayOfWeek, 'enabled', e.target.checked)
                                            }
                                        />
                                        {day.label}
                                    </label>

                                    {day.enabled && (
                                        <div className="working-day-times">
                                            <input
                                                type="time"
                                                value={day.startTime}
                                                onChange={e =>
                                                    updateWorkingDay(day.dayOfWeek, 'startTime', e.target.value)
                                                }
                                            />

                                            <span>to</span>

                                            <input
                                                type="time"
                                                value={day.endTime}
                                                onChange={e =>
                                                    updateWorkingDay(day.dayOfWeek, 'endTime', e.target.value)
                                                }
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="add-employee-actions">
                        <div className="employee-save-actions">
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={() => navigate('/business/employees')}
                            >
                                Go back
                            </button>

                            <button type="submit">
                                Save changes
                            </button>
                        </div>

                        <button
                            type="button"
                            className="remove-employee-button"
                            onClick={() => setShowDeleteConfirmation(true)}
                        >
                            Remove employee
                        </button>
                    </div>
                </form>
            </div>

            {showDeleteConfirmation && (
                <div className="delete-modal-overlay">
                    <div className="delete-modal">
                        <h3>Remove employee?</h3>

                        <p>
                            Are you sure you want to remove this employee?
                            This action cannot be undone.
                        </p>

                        <div className="delete-modal-actions">
                            <button
                                type="button"
                                className="delete-modal-cancel"
                                onClick={() => setShowDeleteConfirmation(false)}
                                disabled={deleting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="confirm-delete-button"
                                onClick={removeEmployee}
                                disabled={deleting}
                            >
                                {deleting ? 'Removing...' : 'Yes, remove'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ToastContainer
                position="top-right"
                autoClose={4000}
                theme="colored"
                transition={Bounce}
            />
        </div>
    );
}

export default EditEmployee;
