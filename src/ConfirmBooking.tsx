
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { Bounce } from 'react-toastify/unstyled';
import './styles/confirm-booking.css';

interface BookingDetails {
    studioId: string;
    business: {
        name: string;
        address: string;
        city: string;
    };
    service: {
        id: string;
        name: string;
        duration_minutes: number;
        price: number;
    };
    employee: {
        id: string;
        name: string;
    };
    date: string;
    startTime: string;
}

function ConfirmBooking() {
    const location = useLocation();
    const navigate = useNavigate();

    const booking = location.state as BookingDetails | null;

    const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [isBooking, setIsBooking] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(false);

    useEffect(() => {
        async function checkLogin() {
            try {
                const req = await fetch('/api/checkIfLogged', {
                    credentials: 'include'
                });

                const data = await req.json();
                setIsLoggedIn(req.ok && Boolean(data.userId));
            } catch (error) {
                console.error(error);
                setIsLoggedIn(false);
            }
        }

        checkLogin();
    }, []);

    if (!booking) {
        return (
            <div className="confirm-booking">
                <h2>Booking details not found</h2>
                <button onClick={() => navigate(-1)}>
                    Go back
                </button>
            </div>
        );
    }

    const bookingDetails: BookingDetails = booking;

    async function createBooking() {
        if (isBooking) return;

        setIsBooking(true);

        try {
            const req = await fetch('/api/appointments', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    studioId: bookingDetails.studioId,
                    serviceId: bookingDetails.service.id,
                    staffId: bookingDetails.employee.id,
                    date: bookingDetails.date,
                    startTime: bookingDetails.startTime
                })
            });

            const data = await req.json();

            if (req.status === 401) {
                navigate('/login', { state: { booking: bookingDetails } });
                return;
            }

            if (!req.ok) {
                toast.error(data.message || 'Could not create appointment.');
                return;
            }

            setBookingSuccess(true);
            setShowConfirmation(false);
            toast.success('Your appointment has been successfully booked.');
        } catch (error) {
            console.error(error);
            toast.error('Something went wrong. Please try again.');
        } finally {
            setIsBooking(false);
        }
    }

    const formattedDate = new Date(
        `${bookingDetails.date}T12:00:00`
    ).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    return (
        <div className="confirm-booking">
            <div className="confirm-booking-content">
                <h2>Confirm your appointment</h2>

                <div className="confirmation-details">
                    <h3>{bookingDetails.business.name}</h3>
                    <p>
                        {bookingDetails.business.address}, {bookingDetails.business.city}
                    </p>

                    <hr />

                    <p>
                        <strong>Service:</strong> {bookingDetails.service.name}
                    </p>

                    <p>
                        <strong>Employee:</strong> {bookingDetails.employee.name}
                    </p>

                    <p>
                        <strong>Date:</strong> {formattedDate}
                    </p>

                    <p>
                        <strong>Time:</strong> {bookingDetails.startTime.slice(0, 5)}
                    </p>

                    <p>
                        <strong>Duration:</strong> {bookingDetails.service.duration_minutes} minutes
                    </p>

                    <p>
                        <strong>Price:</strong> {Number(bookingDetails.service.price).toFixed(2)}
                    </p>
                </div>

                {isLoggedIn === null ? (
                    <p>Checking your account...</p>
                ) : !isLoggedIn ? (
                    <div className="confirm-booking-actions">
                        <p style={{ textAlign: 'center' }}>
                            You need to log in to make a reservation.
                        </p>

                        <button
                            type="button"
                            onClick={() => navigate('/login', {
                                state: { booking: bookingDetails }
                            })}
                        >
                            Log in to make a reservation
                        </button>
                    </div>
                ) : bookingSuccess ? (
                    <div className="confirm-booking-actions">
                        <button onClick={() => navigate('/')}>
                            Back to home
                        </button>
                    </div>
                ) : (
                    <div className="confirm-booking-actions">
                        <button
                            type="button"
                            onClick={() => setShowConfirmation(true)}
                        >
                            Confirm booking
                        </button>
                    </div>
                )}
            </div>

            {showConfirmation && (
                <div className="booking-modal-overlay">
                    <div className="booking-modal">
                        <h3>Confirm appointment?</h3>

                        <p>
                            Are you sure you want to book this appointment?
                            Please make sure all the booking details are correct.
                        </p>

                        <div className="booking-modal-actions">
                            <button
                                type="button"
                                className="booking-modal-cancel"
                                onClick={() => setShowConfirmation(false)}
                                disabled={isBooking}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="booking-modal-confirm"
                                onClick={createBooking}
                                disabled={isBooking}
                            >
                                {isBooking ? 'Booking...' : 'Yes, book appointment'}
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

export default ConfirmBooking;
