
import { useNavigate } from "react-router-dom";
import './styles/me.css';
import UserLogin from '/user-login.png';
import { useContext, useEffect, useRef, useState } from "react";
import UserContext from "./UserContext";
import type { UserData } from "./types/types";
import ChangeAvatarIcon from './assets/change-avatar-icon.svg';
import { Bounce, toast, ToastContainer } from 'react-toastify';

function Me() {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const context = useContext(UserContext);

    const [userData, setUserData] = useState<UserData | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);

    const [firstName, setFirstName] = useState('');
    const [secondName, setSecondName] = useState('');
    const [rememberData, setRememberData] = useState({
        firstName: '',
        secondName: ''
    });

    useEffect(() => {
        if (!context.loggedIn) {
            navigate('/');
            setLoading(false);
            return;
        }

        (async function getUserData() {
            try {
                const req = await fetch('/api/getUserData');
                const data = await req.json();

                if (req.ok) {
                    setUserData(data);
                    setFirstName(data.user.first_name);
                    setSecondName(data.user.second_name);
                }
            } catch (error) {
                console.log('Error getting user data:', error);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            'image/png',
            'image/jpeg',
            'image/svg+xml',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            toast.error('Only PNG, JPG, JPEG, SVG and WEBP files are allowed.');
            e.target.value = '';
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {
            const req = await fetch('/api/uploadFile', {
                method: "POST",
                body: formData
            });

            const data = await req.json();

            if (!req.ok) {
                toast.error(data.message || "Unexpected error while uploading image");
            } else {
                window.location.reload();
            }
        } catch (error) {
            console.log('Error uploading file:', error);
            toast.error('Error uploading image');
        }
    }

    async function saveData() {
        try {
            const req = await fetch('/api/updateUserNames', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    first_name: firstName,
                    second_name: secondName
                })
            });

            if (!req.ok) {
                const data = await req.json();
                toast.error(data.message || 'Could not save your data');
                return;
            }

            setIsEditing(false);
            toast.success('Data updated successfully');
        } catch (error) {
            console.log('Error saving user data:', error);
            toast.error('Something went wrong');
        }
    }

    return (
        <>
            {!loading && context.loggedIn && (
                <div className="me">
                    <div className="me-content">
                        <div
                            className="avatar-container"
                            onClick={() => isEditing && fileInputRef.current?.click()}
                        >
                            <img
                                src={userData?.user.profile_image || UserLogin}
                                alt="User profile"
                                className="user-avatar"
                            />
                            {isEditing && (
                                <img
                                    src={ChangeAvatarIcon}
                                    alt="Change avatar"
                                    className="change-avatar-icon"
                                />
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                ref={fileInputRef}
                                onChange={handleImageChange}
                                hidden
                            />
                        </div>

                        <span>
                            <p>First name</p>
                            <input
                                type="text"
                                value={firstName}
                                disabled={!isEditing}
                                onChange={(e) => setFirstName(e.target.value)}
                            />
                        </span>

                        <span>
                            <p>Second name</p>
                            <input
                                type="text"
                                value={secondName}
                                disabled={!isEditing}
                                onChange={(e) => setSecondName(e.target.value)}
                            />
                        </span>

                        {isEditing ? (
                            <div className="editing-buttons">
                                <button
                                    onClick={() => {
                                        setFirstName(rememberData.firstName);
                                        setSecondName(rememberData.secondName);
                                        setIsEditing(false);
                                    }}
                                    id="cancel-data"
                                >
                                    Cancel editing
                                </button>
                                <button onClick={saveData} id="save-data">
                                    Save data
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => {
                                    setIsEditing(true);
                                    setRememberData({ firstName, secondName });
                                }}
                            >
                                Change data
                            </button>
                        )}
                    </div>
                </div>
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
        </>
    );
}

export default Me;
