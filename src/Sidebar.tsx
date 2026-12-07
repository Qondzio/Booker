import { useNavigate } from 'react-router-dom';
import './styles/sidebar.css';
import ProfileIcon from '/profile-icon.svg'
import ScheduleIcon from '/schedule-icon.svg'
import SettingsIcon from '/settings-icon.svg'
import LogoutIcon from '/logout-icon.svg'
import HistoryIcon from '/history-icon.svg'
import AddIcon from '/add-icon.svg'
import {  useEffect, useState } from 'react';

function Sidebar() {
    const navigate = useNavigate();
    const [hasBusiness, setHasBusiness] = useState(false);
    const [loading, setLoading] = useState(true);
    

    useEffect(() => {
        (async function checkBusiness() {
            try {
                const req = await fetch('/api/business/hasBusiness');

                if (req.ok) {
                    const data = await req.json();
                    setHasBusiness(data.hasBusiness);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    async function logoutUser(){
        const req=await fetch('/api/logoutUser', {
            method: 'POST'
        });
        if(req.ok){
            window.location.href='/';
        }
    }
    

    return (
    <>
        {!loading && (
            <aside className="sidebar">
                <div className="sidebar-top">
                    <button onClick={() => navigate('/me')}>
                        <img className="sidebar-icon" src={ProfileIcon} alt="profile-icon" />
                        <p className="sidebar-text">Profile</p>
                    </button>

                    <button onClick={() => navigate('/bookings')}>
                        <img className="sidebar-icon" src={HistoryIcon} alt="history-icon" />
                        <p className="sidebar-text">Bookings</p>
                    </button>

                    {!hasBusiness ? (
                        <button onClick={() => navigate('/create-business')}>
                            <img className="sidebar-icon" src={AddIcon} alt="add-icon" />
                            <p className="sidebar-text">Add business</p>
                        </button>
                    ) : (
                        <button onClick={() => navigate('/business/dashboard')}>
                            <img className="sidebar-icon" src={ScheduleIcon} alt="schedule-icon" />
                            <p className="sidebar-text">Schedule</p>
                        </button>
                    )}
                </div>

                <div className="sidebar-bottom">
                    <button onClick={() => navigate('/settings')}>
                        <img className="sidebar-icon" src={SettingsIcon} alt="settings-icon" />
                        <p className="sidebar-text">Settings</p>
                    </button>

                    <button onClick={logoutUser}>
                        <img className="sidebar-icon" src={LogoutIcon} alt="logout-icon" />
                        <p className="sidebar-text">Logout</p>
                    </button>
                </div>
            </aside>
        )}
    </>
);
}

export default Sidebar;
