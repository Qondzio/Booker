
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { Bounce } from 'react-toastify/unstyled';
import './styles/business-services.css';
import type { BusinessService } from './types/types';
import SettingsIcon from '/settings-icon-black.svg';

function BusinessServices() {
    const navigate = useNavigate();

    const [services, setServices] = useState<BusinessService[]>([]);
    const [name, setName] = useState('');
    const [duration, setDuration] = useState('30');
    const [price, setPrice] = useState('');
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [serviceToDelete, setServiceToDelete] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editDuration, setEditDuration] = useState('');
    const [editPrice, setEditPrice] = useState('');

    useEffect(() => {
        getServices();
    }, []);

    async function getServices() {
        try {
            const req = await fetch('/api/business/services', {
                credentials: 'include'
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not load services.');
                return;
            }

            setServices(data.services);
        } catch {
            toast.error('Something went wrong while loading services.');
        }
    }

    async function addService(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!name.trim() || !duration || !price) {
            toast.error('Please fill in all fields.');
            return;
        }

        if (Number(duration) <= 0 || Number(price) < 0) {
            toast.error('Please enter a valid duration and price.');
            return;
        }

        setSaving(true);

        try {
            const req = await fetch('/api/business/services', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: name.trim(),
                    duration_minutes: Number(duration),
                    price: Number(price)
                })
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not add service.');
                return;
            }

            setServices(prev => [...prev, data.service]);
            setName('');
            setDuration('30');
            setPrice('');

            toast.success('Service added successfully.');
        } catch {
            toast.error('Something went wrong.');
        } finally {
            setSaving(false);
        }
    }

    async function updateService(id: string) {
        if (!editDuration || !editPrice) {
            toast.error('Please fill in all fields.');
            return;
        }

        if (
            !Number.isInteger(Number(editDuration)) ||
            Number(editDuration) <= 0 ||
            !Number.isFinite(Number(editPrice)) ||
            Number(editPrice) < 0
        ) {
            toast.error('Please enter a valid duration and price.');
            return;
        }

        setSaving(true);

        try {
            const req = await fetch(`/api/business/services/${id}`, {
                method: 'PUT',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    duration_minutes: Number(editDuration),
                    price: Number(editPrice)
                })
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not update service.');
                return;
            }

            setServices(prev =>
                prev.map(service =>
                    service.id === id ? data.service : service
                )
            );

            setEditingId(null);
            toast.success('Service updated successfully.');
        } catch {
            toast.error('Something went wrong.');
        } finally {
            setSaving(false);
        }
    }

    async function deleteService() {
        if (!serviceToDelete) return;

        setDeletingId(serviceToDelete);

        try {
            const req = await fetch(`/api/business/services/${serviceToDelete}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login');
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not delete service.');
                return;
            }

            setServices(prev =>
                prev.filter(service => service.id !== serviceToDelete)
            );

            setServiceToDelete(null);
            setEditingId(null);
            toast.success('Service deleted successfully.');
        } catch {
            toast.error('Something went wrong while deleting service.');
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <div className="business-services">
            <div className="business-services-content">
                <h2>Services</h2>
                <p>Manage the services your business offers.</p>

                <form className="add-service-form" onSubmit={addService}>
                    <h3>Add a service</h3>

                    <label htmlFor="service-name">Service name</label>
                    <input
                        id="service-name"
                        type="text"
                        placeholder="e.g. Haircut"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                    />

                    <label htmlFor="service-duration">Duration (minutes)</label>
                    <input
                        id="service-duration"
                        type="number"
                        min="1"
                        value={duration}
                        onChange={e => setDuration(e.target.value)}
                        required
                    />

                    <label htmlFor="service-price">Price</label>
                    <input
                        id="service-price"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="e.g. 25.00"
                        value={price}
                        onChange={e => setPrice(e.target.value)}
                        required
                    />

                    <button type="submit" disabled={saving}>
                        {saving ? 'Adding...' : 'Add service'}
                    </button>
                </form>

                <div className="business-services-list">
                    <h3>Your services</h3>

                    {services.length === 0 ? (
                        <p>You haven't added any services yet.</p>
                    ) : (
                        services.map(service => (
                            <div className="business-service-item" key={service.id}>
                                <div className="business-service-info">
                                    <h4>{service.name}</h4>
                                    <p>
                                        {service.duration_minutes} minutes
                                        <span> · </span>
                                        {Number(service.price).toFixed(2)}
                                    </p>
                                </div>

                                <div className="business-service-actions">
                                    <button
                                        type="button"
                                        className="edit-service-button"
                                        onClick={() => {
                                            setEditingId(
                                                editingId === service.id ? null : service.id
                                            );
                                            setEditDuration(String(service.duration_minutes));
                                            setEditPrice(String(service.price));
                                        }}
                                        title="Edit service"
                                    >
                                        <img src={SettingsIcon} alt="Settings" />
                                    </button>

                                    <button
                                        type="button"
                                        className="delete-service-button"
                                        onClick={() => setServiceToDelete(service.id)}
                                    >
                                        Delete
                                    </button>
                                </div>

                                {editingId === service.id && (
                                    <div className="edit-service-form">
                                        <label htmlFor={`edit-duration-${service.id}`}>
                                            Duration (minutes)
                                        </label>
                                        <input
                                            id={`edit-duration-${service.id}`}
                                            type="number"
                                            min="1"
                                            value={editDuration}
                                            onChange={e => setEditDuration(e.target.value)}
                                        />

                                        <label htmlFor={`edit-price-${service.id}`}>
                                            Price
                                        </label>
                                        <input
                                            id={`edit-price-${service.id}`}
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={editPrice}
                                            onChange={e => setEditPrice(e.target.value)}
                                        />

                                        <div className="edit-service-actions">
                                            <button
                                                type="button"
                                                className="cancel-edit-button"
                                                onClick={() => setEditingId(null)}
                                                disabled={saving}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => updateService(service.id)}
                                                disabled={saving}
                                            >
                                                {saving ? 'Saving...' : 'Save changes'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                <button
                    type="button"
                    className="back-to-dashboard-button"
                    onClick={() => navigate('/business/dashboard')}
                >
                    Back to dashboard
                </button>
            </div>

            {serviceToDelete && (
                <div className="service-delete-overlay">
                    <div className="service-delete-modal">
                        <h3>Delete service?</h3>
                        <p>
                            Are you sure you want to delete this service?
                        </p>

                        <div className="service-delete-actions">
                            <button
                                type="button"
                                onClick={() => setServiceToDelete(null)}
                                disabled={deletingId !== null}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="confirm-service-delete"
                                onClick={deleteService}
                                disabled={deletingId !== null}
                            >
                                {deletingId ? 'Deleting...' : 'Yes, delete'}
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

export default BusinessServices;
