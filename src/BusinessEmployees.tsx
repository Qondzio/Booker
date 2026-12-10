
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { Bounce } from 'react-toastify/unstyled';
import './styles/business-employees.css';
import type { Employee } from './types/types';
import SettingsIconBlack from '/settings-icon-black.svg';

function BusinessEmployees() {
    const navigate = useNavigate();

    const [employees, setEmployees] = useState<Employee[]>([]);

    useEffect(() => {
        async function getEmployees() {
            try {
                const req = await fetch('/api/business/employees', {
                    credentials: 'include'
                });

                if (req.status === 401) {
                    navigate('/login');
                    return;
                }

                const data = await req.json();

                if (!req.ok) {
                    toast.error(data.message || 'Could not load employees.');
                    return;
                }

                setEmployees(data.employees || []);
            } catch {
                toast.error('Something went wrong while loading employees.');
            }
        }

        getEmployees();
    }, [navigate]);

    return (
        <div className="business-employees">
            <div className="employees-header">
                <div>
                    <h2>Employees</h2>
                    <p>Manage your employees and the services they provide.</p>
                </div>

                <button
                    className="add-employee-button"
                    onClick={() => navigate('/business/add-employee')}
                >
                    + Add employee
                </button>
            </div>

            {employees.length === 0 ? (
                <div className="employees-empty">
                    <h3>No employees yet</h3>
                    <p>You haven't added any employees to your business.</p>
                </div>
            ) : (
                <div className="employees-list">
                    {employees.map(employee => (
                        <div className="employee-card" key={employee.id} onClick={() => navigate(`/business/edit-employee/${employee.id}`)}>
                            <div className="employee-card-header">
                                <div className="employee-avatar">
                                    {employee.name?.charAt(0).toUpperCase() || '?'}
                                </div>

                                <div className="employee-heading">
                                    <h3>{employee.name}</h3>
                                </div>

                                <button
                                    className="edit-employee-button"
                                    aria-label={`Edit ${employee.name}`}
                                >
                                    <img src={SettingsIconBlack} alt="Edit employee" />
                                </button>
                            </div>
                        </div>
                    ))}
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

export default BusinessEmployees;
