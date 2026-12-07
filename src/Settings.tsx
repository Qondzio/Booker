
import { useState } from 'react';
import { Bounce, toast, ToastContainer } from 'react-toastify';
import { validateNewPassword } from './validator/validate.ts';
import './styles/settings.css';
import LoadingIcon from '/loading-icon.svg'

function Settings() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const errors = validateNewPassword(password, confirmPassword);

    const isFormEmpty =
        !currentPassword ||
        !password ||
        !confirmPassword;

    const hasErrors = Object.values(errors).some(
        error => error.some(message => message !== '')
    );

    async function resetPassword(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (isFormEmpty) {
            toast.error('Please fill in all fields.');
            return;
        }

        if (hasErrors) {
            Object.values(errors).flat().forEach(message => {
                if (message) toast.error(message);
            });
            return;
        }

        setLoading(true);

        try {
            const req = await fetch('/api/resetPassword', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    currentPassword,
                    password
                })
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || 'Could not reset password.');
                return;
            }

            setCurrentPassword('');
            setPassword('');
            setConfirmPassword('');

            toast.success('Password changed successfully.');
        } catch (error) {
            console.error('Error resetting password:', error);
            toast.error('Something went wrong.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="settings">
            <div className="settings-content">
                <h2>Settings</h2>

                <form onSubmit={resetPassword}>
                    <h3>Change password</h3>

                    <label htmlFor="current-password">
                        Current password
                    </label>
                    <input
                        id="current-password"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        required
                    />

                    <label htmlFor="new-password">
                        New password
                    </label>
                    <input
                        id="new-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter new password"
                        required
                    />

                    <label htmlFor="confirm-password">
                        Confirm new password
                    </label>
                    <input
                        id="confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? <img src={LoadingIcon} width={19} alt="loading-icon" /> : 'Save new password'}
                    </button>
                </form>
            </div>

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

export default Settings;
