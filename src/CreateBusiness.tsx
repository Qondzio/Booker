
import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { toast, ToastContainer, Bounce } from 'react-toastify';
import type { Service, CreateEmployee } from './types/types';
import './styles/create-business.css';
import LoadingIcon from '/loading-icon.svg';

const weekdays = [
    { dayOfWeek: 1, label: 'Monday' },
    { dayOfWeek: 2, label: 'Tuesday' },
    { dayOfWeek: 3, label: 'Wednesday' },
    { dayOfWeek: 4, label: 'Thursday' },
    { dayOfWeek: 5, label: 'Friday' },
    { dayOfWeek: 6, label: 'Saturday' },
    { dayOfWeek: 0, label: 'Sunday' }
];

type BusinessWorkingDay = {
    dayOfWeek: number;
    label: string;
    enabled: boolean;
    startTime: string;
    endTime: string;
};

function CreateBusiness() {
    const [businessName, setBusinessName] = useState('');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [logo, setLogo] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState('');
    const [employees, setEmployees] = useState<CreateEmployee[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [businessWorkingHours, setBusinessWorkingHours] = useState<BusinessWorkingDay[]>(
        weekdays.map(day => ({
            ...day,
            enabled: day.dayOfWeek >= 1 && day.dayOfWeek <= 5,
            startTime: '09:00',
            endTime: '17:00'
        }))
    );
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

    function updateBusinessWorkingHours(
        dayOfWeek: number,
        field: 'enabled' | 'startTime' | 'endTime',
        value: boolean | string
    ) {
        setBusinessWorkingHours(prev =>
            prev.map(day =>
                day.dayOfWeek === dayOfWeek
                    ? { ...day, [field]: value }
                    : day
            )
        );
    }

    function addEmployee() {
        setEmployees(prev => [
            ...prev,
            {
                name: '',
                email: '',
                serviceIndexes: [],
                workingHours: weekdays.map(day => ({
                    ...day,
                    enabled: false,
                    startTime: '09:00',
                    endTime: '17:00'
                }))
            }
        ]);
    }

    function updateEmployee(
        index: number,
        field: 'name' | 'email',
        value: string
    ) {
        setEmployees(prev =>
            prev.map((employee, i) =>
                i === index ? { ...employee, [field]: value } : employee
            )
        );
    }

    function updateEmployeeWorkingHours(
        employeeIndex: number,
        dayOfWeek: number,
        field: 'enabled' | 'startTime' | 'endTime',
        value: boolean | string
    ) {
        setEmployees(prev =>
            prev.map((employee, index) =>
                index === employeeIndex
                    ? {
                        ...employee,
                        workingHours: employee.workingHours.map(day =>
                            day.dayOfWeek === dayOfWeek
                                ? { ...day, [field]: value }
                                : day
                        )
                    }
                    : employee
            )
        );
    }

    function toggleEmployeeService(
        employeeIndex: number,
        serviceIndex: number
    ) {
        setEmployees(prev =>
            prev.map((employee, i) => {
                if (i !== employeeIndex) return employee;

                const selected = employee.serviceIndexes.includes(serviceIndex);

                return {
                    ...employee,
                    serviceIndexes: selected
                        ? employee.serviceIndexes.filter(index => index !== serviceIndex)
                        : [...employee.serviceIndexes, serviceIndex]
                };
            })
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

        setEmployees(prev =>
            prev.map(employee => ({
                ...employee,
                serviceIndexes: employee.serviceIndexes
                    .filter(serviceIndex => serviceIndex !== index)
                    .map(serviceIndex =>
                        serviceIndex > index ? serviceIndex - 1 : serviceIndex
                    )
            }))
        );
    }

    async function createBusiness() {
        if (!businessName.trim() || !address.trim() || !city.trim()) {
            toast.error('Please fill in all business details.');
            return;
        }

        if (!businessWorkingHours.some(day => day.enabled)) {
            toast.error('Please select at least one business working day.');
            return;
        }

        if (businessWorkingHours.some(day =>
            day.enabled && day.startTime >= day.endTime
        )) {
            toast.error('Business closing times must be later than opening times.');
            return;
        }

        if (employees.some(employee => !employee.name.trim())) {
            toast.error('Please enter a name for every employee.');
            return;
        }

        if (employees.some(employee =>
            !employee.workingHours.some(day => day.enabled)
        )) {
            toast.error('Please select at least one working day for every employee.');
            return;
        }

        if (employees.some(employee =>
            employee.workingHours.some(day =>
                day.enabled && day.startTime >= day.endTime
            )
        )) {
            toast.error('Employee closing times must be later than opening times.');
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

        const formData = new FormData();

        formData.append('name', businessName.trim());
        formData.append('address', address.trim());
        formData.append('city', city.trim());

        formData.append('businessWorkingHours', JSON.stringify(
            businessWorkingHours.map(day => ({
                dayOfWeek: day.dayOfWeek,
                isOpen: day.enabled,
                openTime: day.enabled ? day.startTime : null,
                closeTime: day.enabled ? day.endTime : null
            }))
        ));

        formData.append('employees', JSON.stringify(
            employees.map(employee => ({
                ...employee,
                workingHours: employee.workingHours
                    .filter(day => day.enabled)
                    .map(({ dayOfWeek, startTime, endTime }) => ({
                        dayOfWeek,
                        startTime,
                        endTime
                    }))
            }))
        ));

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

            window.location.href = '/business/dashboard';
        } catch (error) {
            console.error('Error creating business:', error);
            toast.error('Something went wrong.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="create-business">
            <form
                className="create-business-content"
                onSubmit={async e => {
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

                    <div className="working-days">
                        {businessWorkingHours.map(day => (
                            <div className="working-day" key={day.dayOfWeek}>
                                <label className="working-day-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={day.enabled}
                                        onChange={e =>
                                            updateBusinessWorkingHours(
                                                day.dayOfWeek,
                                                'enabled',
                                                e.target.checked
                                            )
                                        }
                                    />
                                    {day.label}
                                </label>

                                {day.enabled ? (
                                    <div className="working-day-times">
                                        <input
                                            type="time"
                                            value={day.startTime}
                                            onChange={e =>
                                                updateBusinessWorkingHours(
                                                    day.dayOfWeek,
                                                    'startTime',
                                                    e.target.value
                                                )
                                            }
                                        />

                                        <span>to</span>

                                        <input
                                            type="time"
                                            value={day.endTime}
                                            onChange={e =>
                                                updateBusinessWorkingHours(
                                                    day.dayOfWeek,
                                                    'endTime',
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </div>
                                ) : (
                                    <span>Closed</span>
                                )}
                            </div>
                        ))}
                    </div>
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

                            <label>Working days and hours</label>

                            <div className="working-days">
                                {employee.workingHours.map(day => (
                                    <div className="working-day" key={day.dayOfWeek}>
                                        <label className="working-day-checkbox">
                                            <input
                                                type="checkbox"
                                                checked={day.enabled}
                                                onChange={e =>
                                                    updateEmployeeWorkingHours(
                                                        index,
                                                        day.dayOfWeek,
                                                        'enabled',
                                                        e.target.checked
                                                    )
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
                                                        updateEmployeeWorkingHours(
                                                            index,
                                                            day.dayOfWeek,
                                                            'startTime',
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <span>to</span>

                                                <input
                                                    type="time"
                                                    value={day.endTime}
                                                    onChange={e =>
                                                        updateEmployeeWorkingHours(
                                                            index,
                                                            day.dayOfWeek,
                                                            'endTime',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <label>Services this employee can perform</label>

                            {services.length === 0 ? (
                                <p className="field-description">
                                    Add services first to assign them to this employee.
                                </p>
                            ) : (
                                <div className="employee-services">
                                    <label className="employee-service-option employee-service-all">
                                        <input
                                            type="checkbox"
                                            checked={employee.serviceIndexes.length === services.length}
                                            onChange={e =>
                                                setEmployees(prev =>
                                                    prev.map((item, i) =>
                                                        i === index
                                                            ? {
                                                                ...item,
                                                                serviceIndexes: e.target.checked
                                                                    ? services.map((_, serviceIndex) => serviceIndex)
                                                                    : []
                                                            }
                                                            : item
                                                    )
                                                )
                                            }
                                        />
                                        All services
                                    </label>

                                    <div className="employee-services-divider"></div>

                                    {services.map((service, serviceIndex) => (
                                        <label
                                            className="employee-service-option"
                                            key={serviceIndex}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={employee.serviceIndexes.includes(serviceIndex)}
                                                onChange={() =>
                                                    toggleEmployeeService(index, serviceIndex)
                                                }
                                            />
                                            {service.name || `Service ${serviceIndex + 1}`}
                                        </label>
                                    ))}
                                </div>
                            )}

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
