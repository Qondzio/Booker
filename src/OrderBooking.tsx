import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import NoImage from './assets/no-image.png';
import './styles/order-booking.css';
import type {
    BusinessDetailsData,
    BusinessService,
    BusinessEmployee,
    AvailabilitySlot
} from './types/types';

function formatDate(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getLocalDate() {
    return formatDate(new Date());
}

function getTomorrowDate() {
    const date = new Date();
    date.setDate(date.getDate() + 1);

    return formatDate(date);
}

function getMonthName(date: Date) {
    return date.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric'
    });
}

function OrderBooking() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [businessData, setBusinessData] = useState<BusinessDetailsData | null>(null);
    const [selectedService, setSelectedService] = useState<BusinessService | null>(null);
    const [selectedEmployee, setSelectedEmployee] = useState<BusinessEmployee | null>(null);
    const [selectedDate, setSelectedDate] = useState(getTomorrowDate());
    const [availableSlots, setAvailableSlots] = useState<AvailabilitySlot[]>([]);
    const [calendarDate, setCalendarDate] = useState(() => {
        const date = new Date(`${getTomorrowDate()}T12:00:00`);
        return new Date(date.getFullYear(), date.getMonth(), 1);
    });
    const [calendarOpen, setCalendarOpen] = useState(false);

    useEffect(() => {
        async function getBusinessDetails() {
            try {
                const req = await fetch(`/api/business/${id}`);
                const data = await req.json();

                if (req.ok) {
                    setBusinessData(data);
                } else {
                    console.error(data.message || 'Could not load business details.');
                }
            } catch (error) {
                console.error(error);
            }
        }

        if (id) {
            getBusinessDetails();
        }
    }, [id]);

    useEffect(() => {
        if (!id || !selectedService) {
            setAvailableSlots([]);
            return;
        }

        let ignore = false;

        async function getAvailability() {
            const params = new URLSearchParams({
                date: selectedDate,
                serviceId: selectedService!.id
            });

            if (selectedEmployee) {
                params.append('staffId', selectedEmployee.id);
            }

            try {
                const req = await fetch(
                    `/api/business/${id}/availability?${params.toString()}`
                );

                const data = await req.json();

                if (!ignore && req.ok) {
                    setAvailableSlots(data.slots || []);
                } else if (!ignore) {
                    setAvailableSlots([]);
                }
            } catch (error) {
                if (!ignore) {
                    console.error(error);
                    setAvailableSlots([]);
                }
            }
        }

        getAvailability();

        return () => {
            ignore = true;
        };
    }, [id, selectedService, selectedEmployee, selectedDate]);

    function getSelectedDateWorkingHours() {
        if (!businessData) {
            return undefined;
        }

        const selectedDay = new Date(`${selectedDate}T12:00:00`).getDay();

        return businessData.business.businessWorkingHours?.find(
            day => day.dayOfWeek === selectedDay
        );
    }

    function changeMonth(amount: number) {
        setCalendarDate(current =>
            new Date(
                current.getFullYear(),
                current.getMonth() + amount,
                1
            )
        );
    }

    function selectDate(day: number) {
        const date = new Date(
            calendarDate.getFullYear(),
            calendarDate.getMonth(),
            day
        );

        const formattedDate = formatDate(date);

        if (formattedDate < getTomorrowDate()) {
            return;
        }

        setSelectedDate(formattedDate);
        setCalendarOpen(false);
    }

    function selectTimeSlot(slot: AvailabilitySlot) {
        if (!businessData || !selectedService) {
            return;
        }

        const employee = businessData.employees.find(
            employee => employee.id === slot.staff_id
        );

        if (!employee) {
            return;
        }

        navigate('/confirmBooking', {
            state: {
                studioId: id,
                business: businessData.business,
                service: selectedService,
                employee,
                date: selectedDate,
                startTime: slot.start_time
            }
        });
    }

    if (!businessData) {
        return null;
    }

    const selectedDayHours = getSelectedDateWorkingHours();
    const today = getLocalDate();
    const firstDayOfMonth = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth(),
        1
    ).getDay();

    const daysInMonth = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() + 1,
        0
    ).getDate();

    const calendarDays = [
        ...Array.from({ length: firstDayOfMonth }, () => null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1)
    ];

    const employeeSlots = availableSlots.reduce<
        Record<string, { name: string; slots: AvailabilitySlot[] }>
    >((groups, slot) => {
        if (!groups[slot.staff_id]) {
            groups[slot.staff_id] = {
                name: slot.employee_name,
                slots: []
            };
        }

        groups[slot.staff_id].slots.push(slot);

        return groups;
    }, {});

    const selectedDateLabel = new Date(
        `${selectedDate}T12:00:00`
    ).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });

    const currentMonth = new Date();
    const previousMonthDisabled =
        calendarDate.getFullYear() === currentMonth.getFullYear() &&
        calendarDate.getMonth() <= currentMonth.getMonth();

    return (
        <div className="business-details">
            <div className="business-details-header">
                <img
                    src={businessData.business.logo_url || NoImage}
                    alt="Business logo"
                    className="business-details-logo"
                />

                <div>
                    <h2>{businessData.business.name}</h2>

                    <p>
                        {businessData.business.address}, {businessData.business.city}
                    </p>

                    <p>
                        {selectedDayHours?.isOpen &&
                        selectedDayHours.openTime &&
                        selectedDayHours.closeTime
                            ? `${selectedDayHours.openTime} - ${selectedDayHours.closeTime}`
                            : 'Closed on selected day'}
                    </p>
                </div>
            </div>

            <div className="business-booking">
                <section className="booking-selection">
                    <h3>Choose a service</h3>

                    <div className="booking-options">
                        {businessData.services.map(service => (
                            <button
                                type="button"
                                key={service.id}
                                className={selectedService?.id === service.id ? 'selected' : ''}
                                onClick={() => setSelectedService(
                                    selectedService?.id === service.id ? null : service
                                )}
                            >
                                <strong>{service.name}</strong>
                                <span>{service.duration_minutes} minutes</span>
                                <span>{Number(service.price).toFixed(2)}</span>
                            </button>
                        ))}
                    </div>
                </section>

                <section className="booking-selection">
                    <h3>Choose an employee</h3>

                    <div className="booking-options">
                        <button
                            type="button"
                            className={!selectedEmployee ? 'selected' : ''}
                            onClick={() => setSelectedEmployee(null)}
                        >
                            No preference
                        </button>

                        {businessData.employees.map(employee => (
                            <button
                                type="button"
                                key={employee.id}
                                className={selectedEmployee?.id === employee.id ? 'selected' : ''}
                                onClick={() => setSelectedEmployee(
                                    selectedEmployee?.id === employee.id ? null : employee
                                )}
                            >
                                {employee.name}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="booking-selection">
                    <h3>Choose a date</h3>

                    <div className="custom-date-picker">
                        <button
                            type="button"
                            className="date-picker-trigger"
                            aria-expanded={calendarOpen}
                            onClick={() => setCalendarOpen(!calendarOpen)}
                        >
                            <div className="date-picker-icon">
                                <svg
                                    viewBox="0 0 24 24"
                                    width="21"
                                    height="21"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <rect x="3" y="5" width="18" height="16" rx="2" />
                                    <path d="M16 3v4M8 3v4M3 10h18" />
                                </svg>
                            </div>

                            <span>{selectedDateLabel}</span>

                            <svg
                                className={`date-chevron ${calendarOpen ? 'rotated' : ''}`}
                                viewBox="0 0 24 24"
                                width="18"
                                height="18"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="m6 9 6 6 6-6" />
                            </svg>
                        </button>

                        {calendarOpen && (
                            <div className="calendar-popup">
                                <div className="calendar-header">
                                    <button
                                        type="button"
                                        onClick={() => changeMonth(-1)}
                                        disabled={previousMonthDisabled}
                                        aria-label="Previous month"
                                    >
                                        &#8249;
                                    </button>

                                    <h4>{getMonthName(calendarDate)}</h4>

                                    <button
                                        type="button"
                                        onClick={() => changeMonth(1)}
                                        aria-label="Next month"
                                    >
                                        &#8250;
                                    </button>
                                </div>

                                <div className="calendar-grid">
                                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                                        <span className="calendar-weekday" key={day}>
                                            {day}
                                        </span>
                                    ))}

                                    {calendarDays.map((day, index) => {
                                        if (day === null) {
                                            return (
                                                <span
                                                    className="calendar-empty"
                                                    key={`empty-${index}`}
                                                />
                                            );
                                        }

                                        const date = formatDate(
                                            new Date(
                                                calendarDate.getFullYear(),
                                                calendarDate.getMonth(),
                                                day
                                            )
                                        );

                                        const isSelected = date === selectedDate;
                                        const isToday = date === today;
                                        const isDisabled = date < getTomorrowDate();

                                        return (
                                            <button
                                                type="button"
                                                key={date}
                                                disabled={isDisabled}
                                                className={[
                                                    'calendar-day',
                                                    isSelected ? 'selected' : '',
                                                    isToday ? 'today' : ''
                                                ].filter(Boolean).join(' ')}
                                                onClick={() => selectDate(day)}
                                            >
                                                {day}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                <section className="booking-availability">
                    <div className="availability-heading">
                        <div>
                            <h3>Available appointments</h3>
                            <p>Choose an employee and an available time.</p>
                        </div>
                    </div>

                    {!selectedService ? (
                        <p className="availability-message">
                            Select a service to see available appointments.
                        </p>
                    ) : !selectedDayHours?.isOpen ? (
                        <p className="availability-message">
                            The business is closed on this day.
                        </p>
                    ) : availableSlots.length === 0 ? (
                        <p className="availability-message">
                            No available appointments for this date.
                        </p>
                    ) : (
                        <div className="employee-slots">
                            {Object.entries(employeeSlots).map(([staffId, employee]) => (
                                <div className="employee-slot-column" key={staffId}>
                                    <div className="employee-slot-header">
                                        <div className="employee-avatar">
                                            {employee.name.charAt(0).toUpperCase()}
                                        </div>

                                        <h4>{employee.name}</h4>
                                        <span>Available times</span>
                                    </div>

                                    <div className="employee-slot-times">
                                        {employee.slots.map(slot => (
                                            <button
                                                type="button"
                                                className="employee-time-slot"
                                                key={`${slot.staff_id}-${slot.start_time}`}
                                                onClick={() => selectTimeSlot(slot)}
                                            >
                                                {slot.start_time}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default OrderBooking;