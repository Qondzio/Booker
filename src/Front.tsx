import BackgroundImage from '/front-background.jpg';
import './styles/front.css';
import SearchIcon from './assets/search-icon.svg';
import UserNoImage from '/user-no-image.png';
import UserLogin from '/user-login.png';
import { useNavigate } from 'react-router-dom';
import { useContext, useState } from 'react';
import UserContext from './UserContext';

function Front() {
    const nav = useNavigate();
    const context = useContext(UserContext);
    const [search, setSearch] = useState('');

    async function logoutUser() {
        const req = await fetch('/api/logoutUser', {
            method: 'POST'
        });

        if (req.ok) {
            window.location.href = '/';
        }
    }

    function searchBusiness() {
        const searchTerm = search.trim();

        if (!searchTerm) return;
        
        nav(`/search?q=${encodeURIComponent(searchTerm)}`);
    }

    return (
        <div className="front" style={{ backgroundImage: `url(${BackgroundImage})` }}>
            <div className="header">
                <h1>Booker</h1>

                {context.loggedIn ? (
                    <div className="profile-menu" onClick={() => nav('/me')}>
                        <img
                            src={context.profile_image || UserNoImage}
                            id="user-avatar-logo"
                            alt="user-avatar-logo"
                        />

                        <div className="dropdown">
                            <button onClick={() => nav('/me')}>
                                My profile
                            </button>

                            <button
                                onClick={e => {
                                    e.stopPropagation();
                                    logoutUser();
                                }}
                                id="logout"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                ) : (
                    <button id="login" onClick={() => nav('/login')}>
                        <img src={UserLogin} alt="user-no-avatar" width={18} />
                        Login
                    </button>
                )}
            </div>

            <div className="search">
                <h2>Find your favourite barber</h2>
                <h4>Type location or name</h4>

                <form onSubmit={e => {
                    e.preventDefault();
                    searchBusiness();
                }}>
                    <img src={SearchIcon} alt="search-icon" id="search-icon" />

                    <input
                        type="text"
                        size={40}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search by business name or location"
                    />
                </form>
            </div>
        </div>
    );
}

export default Front;
