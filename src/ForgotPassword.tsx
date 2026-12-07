
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Bounce, toast, ToastContainer } from 'react-toastify';
import LoadingIcon from '/loading-icon.svg';
import './styles/login.css';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loadingIcon, setLoadingIcon] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    const navigate = useNavigate();

    async function sendResetLink() {
        if (!email.trim()) {
            toast.error('Please enter your email address.');
            return;
        }

        setLoadingIcon(true);

        try {
            const req = await fetch('/api/forgotPassword', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || 'Could not send reset email.');
                return;
            }

            setEmailSent(true);

        } catch (error) {
            console.error('Error sending reset email:', error);
            toast.error('Something went wrong.');
        } finally {
            setLoadingIcon(false);
        }
    }

    return (
        <div className="login">
            {emailSent ? (
                <div className="email-sent">
                    <p>
                        If an account exists with this email address,
                        a password reset link has been sent.
                        Please check your inbox.
                    </p>
                </div>
            ) : (
                <form onSubmit={(e) => {
                    e.preventDefault();
                    sendResetLink();
                }}>
                    <span>
                        <label htmlFor="email">Email</label>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </span>

                    <span>
                        <button
                            id="login-form"
                            type="submit"
                            disabled={loadingIcon}
                            style={{ width: 150, height: 30 }}
                        >
                            {loadingIcon ? (
                                <img src={LoadingIcon} alt="loading-icon" width={19} />
                            ) : (
                                'Send reset link'
                            )}
                        </button>

                        <p onClick={() => navigate('/login')}>
                            Back to login
                        </p>
                    </span>
                </form>
            )}

            <ToastContainer
                position="top-right"
                autoClose={4000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick={false}
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover={false}
                theme="colored"
                transition={Bounce}
            />
        </div>
    );
}

export default ForgotPassword;
