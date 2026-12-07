
import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Bounce, toast, ToastContainer } from 'react-toastify';
import { validateNewPassword } from './validator/validate.ts';
import LoadingIcon from '/loading-icon.svg';
import './styles/reset-password.css';

function ResetPassword() {
    const { token } = useParams();
    const navigate = useNavigate();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loadingIcon, setLoadingIcon] = useState(false);
    const [passwordReset, setPasswordReset] = useState(false);

    const [tokenStatus, setTokenStatus] = useState<
        'checking' | 'valid' | 'invalid'
    >('checking');

    const errors = validateNewPassword(password, confirmPassword);
    useEffect(() => {
        async function verifyToken() {
            if (!token) {
                setTokenStatus('invalid');
                return;
            }

            try {
                const req = await fetch('/api/verifyResetToken', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ token })
                });

                setTokenStatus(req.ok ? 'valid' : 'invalid');

            } catch (error) {
                console.error('Error verifying reset token:', error);
                setTokenStatus('invalid');
            }
        }

        verifyToken();
    }, [token]);

    async function resetPassword() {
        if (!password || !confirmPassword) {
            toast.error('Please fill in all fields.');
            return;
        }

        const hasErrors = Object.values(errors).some(
            error => error.some(message => message !== '')
        );

        if (hasErrors) {
            Object.values(errors).flat().forEach(message => {
                if (message) toast.error(message);
            });
            return;
        }

        if (!token) {
            toast.error('Invalid reset link.');
            return;
        }

        setLoadingIcon(true);

        try {
            const req = await fetch('/api/resetPasswordWithToken', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    token,
                    password
                })
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || 'Could not reset password.');
                return;
            }

            setPasswordReset(true);
            toast.success('Password changed successfully.');

        } catch (error) {
            console.error('Error resetting password:', error);
            toast.error('Something went wrong.');
        } finally {
            setLoadingIcon(false);
        }
    }

    return (
        <div className="login">
            {tokenStatus === 'checking' ? (
                <div className="email-sent">
                    <p>Checking your reset link...</p>
                </div>
            ) : tokenStatus === 'invalid' ? (
                <div className="email-sent">
                    <p>
                        This password reset link is invalid or has expired.
                        Please request a new one.
                    </p>
                </div>
            ) : passwordReset ? (
                <div className="email-sent">
                    <p>Your password has been successfully changed.</p>
                    <button onClick={() => navigate('/login')}>
        Go to login
    </button>
                </div>
            ) : (
                <form onSubmit={(e) => {
                    e.preventDefault();
                    resetPassword();
                }}>
                    <span>
                        <label htmlFor="password">New password</label>
                        <input
                            type="password"
                            name="password"
                            id="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </span>

                    <span>
                        <label htmlFor="confirmPassword">
                            Confirm new password
                        </label>
                        <input
                            type="password"
                            name="confirmPassword"
                            id="confirmPassword"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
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
                                'Reset password'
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

export default ResetPassword;
