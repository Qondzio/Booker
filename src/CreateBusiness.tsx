import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { toast, ToastContainer, Bounce } from 'react-toastify';
import type { Service, Employee } from './types/types';
import './styles/create-business.css'
import LoadingIcon from '/loading-icon.svg';

function CreateBusiness() {
    const [businessName, setBusinessName] = useState('');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [logo, setLogo] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState('');
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [bufferMinutes, setBufferMinutes] = useState(0);
    const [openTime, setOpenTime] = useState('09:00');
    const [closeTime, setCloseTime] = useState('17:00');
    const [loading, setLoading] = useState(false);

    function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
            toast.error('Only PNG, JPG, JPEG and WEBP files are allowed.');
            e.target.value = '';
            return;
        }

        if (logoPreview) {
            URL.revokeObjectURL(logoPreview);
        }

        setLogo(file);
        setLogoPreview(URL.createObjectURL(file));
    }

    function addEmployee() {
        setEmployees(prev => [...prev, { name: '', email: '' }]);
    }

    function updateEmployee(
        index: number,
        field: keyof Employee,
        value: string
    ) {
        setEmployees(prev =>
            prev.map((employee, i) =>
                i === index ? { ...employee, [field]: value } : employee
            )
        );
    }

    function removeEmployee(index: number) {
        setEmployees(prev => prev.filter((_, i) => i !== index));
    }

    function addService() {
        setServices(prev => [
            ...prev,
            { name: '', duration: 30, price: 0 }
        ]);
    }

    function updateService(
        index: number,
        field: keyof Service,
        value: string | number
    ) {
        setServices(prev =>
            prev.map((service, i) =>
                i === index ? { ...service, [field]: value } : service
            )
        );
    }

    function removeService(index: number) {
        setServices(prev => prev.filter((_, i) => i !== index));
    }

    async function createBusiness() {
        if (!businessName.trim() || !address.trim() || !city.trim()) {
            toast.error('Please fill in all business details.');
            return;
        }

        if (openTime >= closeTime) {
            toast.error('Closing time must be later than opening time.');
            return;
        }

        if (employees.some(employee => !employee.name.trim())) {
            toast.error('Please enter a name for every employee.');
            return;
        }

        if (services.length === 0) {
            toast.error('Please add at least one service.');
            return;
        }

        if (services.some(service =>
            !service.name.trim() ||
            service.duration <= 0 ||
            !Number.isInteger(service.duration) ||
            service.price < 0 ||
            !Number.isFinite(service.price)
        )) {
            toast.error('Please check your service details.');
            return;
        }

        if (bufferMinutes < 0 || !Number.isInteger(bufferMinutes)) {
            toast.error('Please enter a valid time between appointments.');
            return;
        }

        const formData = new FormData();

        formData.append('name', businessName.trim());
        formData.append('address', address.trim());
        formData.append('city', city.trim());
        formData.append('open_time', openTime);
        formData.append('close_time', closeTime);
        formData.append('buffer_minutes', String(bufferMinutes));
        formData.append('employees', JSON.stringify(employees));
        formData.append('services', JSON.stringify(services));

        if (logo) {
            formData.append('logo', logo);
        }

        setLoading(true);

        try {
            const req = await fetch('/api/business/create', {
                method: 'POST',
                credentials: 'include',
                body: formData
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || 'Could not create business.');
                return;
            }
        } catch (error) {
            console.error('Error creating business:', error);
            toast.error('Something went wrong.');
        } finally {
            window.location.href='/business/dashboard'
        }
    }

    return (
        <div className="create-business">
            <form
                className="create-business-content"
                onSubmit={async (e) => {
                    e.preventDefault();
                    await createBusiness();
                }}
            >
                <h2>Create your business</h2>

                <section>
                    <h3>Business details</h3>

                    <label htmlFor="businessName">Business name</label>
                    <input
                        type="text"
                        id="businessName"
                        value={businessName}
                        onChange={e => setBusinessName(e.target.value)}
                        required
                    />

                    <label htmlFor="address">Address</label>
                    <input
                        type="text"
                        id="address"
                        value={address}
                        onChange={e => setAddress(e.target.value)}
                        required
                    />

                    <label htmlFor="city">City</label>
                    <input
                        type="text"
                        id="city"
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        required
                    />

                    <label htmlFor="logo">Business logo</label>
                    <input
                        type="file"
                        id="logo"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoChange}
                    />

                    {logoPreview && (
                        <img
                            src={logoPreview}
                            alt="Business logo preview"
                            className="business-logo-preview"
                        />
                    )}
                </section>

                <section>
                    <h3>Business opening hours</h3>

                    <label htmlFor="openTime">Opening time</label>
                    <input
                        type="time"
                        id="openTime"
                        value={openTime}
                        onChange={e => setOpenTime(e.target.value)}
                        required
                    />

                    <label htmlFor="closeTime">Closing time</label>
                    <input
                        type="time"
                        id="closeTime"
                        value={closeTime}
                        onChange={e => setCloseTime(e.target.value)}
                        required
                    />
                </section>

                <section>
                    <h3>Employees</h3>

                    {employees.map((employee, index) => (
                        <div className="business-item" key={index}>
                            <label>Name</label>
                            <input
                                type="text"
                                value={employee.name}
                                onChange={e =>
                                    updateEmployee(index, 'name', e.target.value)
                                }
                                required
                            />

                            <label>Email</label>
                            <input
                                type="email"
                                value={employee.email}
                                onChange={e =>
                                    updateEmployee(index, 'email', e.target.value)
                                }
                            />

                            <button
                                type="button"
                                className="remove-item"
                                onClick={() => removeEmployee(index)}
                            >
                                Remove employee
                            </button>
                        </div>
                    ))}

                    <button
                        type="button"
                        className="add-item"
                        onClick={addEmployee}
                    >
                        + Add employee
                    </button>
                </section>

                <section>
                    <h3>Services</h3>

                    {services.map((service, index) => (
                        <div className="business-item" key={index}>
                            <label>Service name</label>
                            <input
                                type="text"
                                value={service.name}
                                onChange={e =>
                                    updateService(index, 'name', e.target.value)
                                }
                                required
                            />

                            <label>Duration (minutes)</label>
                            <input
                                type="number"
                                min="1"
                                step="1"
                                value={service.duration}
                                onChange={e =>
                                    updateService(index, 'duration', Number(e.target.value))
                                }
                                required
                            />

                            <label>Price</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={service.price}
                                onChange={e =>
                                    updateService(index, 'price', Number(e.target.value))
                                }
                                required
                            />

                            <button
                                type="button"
                                className="remove-item"
                                onClick={() => removeService(index)}
                            >
                                Remove service
                            </button>
                        </div>
                    ))}

                    <button
                        type="button"
                        className="add-item"
                        onClick={addService}
                    >
                        + Add service
                    </button>
                </section>

                <section>
                    <h3>Appointment settings</h3>

                    <label htmlFor="bufferMinutes">
                        Time between appointments (minutes)
                    </label>

                    <input
                        type="number"
                        id="bufferMinutes"
                        min="0"
                        step="1"
                        value={bufferMinutes}
                        onChange={e => setBufferMinutes(Number(e.target.value))}
                    />

                    <p className="field-description">
                        This is the break between appointments to give employees
                        time to prepare for the next customer.
                    </p>
                </section>

                <button
                    type="submit"
                    className="create-business-submit"
                    disabled={loading}
                >
                    {loading ? (
                        <img src={LoadingIcon} alt="Loading" width={19} />
                    ) : (
                        'Create business'
                    )}
                </button>
            </form>

            <ToastContainer
                position="top-right"
                autoClose={4000}
                theme="colored"
                transition={Bounce}
            />
        </div>
    );
}

export default CreateBusiness;
