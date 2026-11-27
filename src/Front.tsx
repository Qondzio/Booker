import BackgroundImage from '/front-background.jpg'
import './styles/front.css'
import SearchIcon from './assets/search-icon.svg'
import UserNoImage from '/user-no-image.png'
import UserLogin from '/user-login.png'
import { useNavigate } from 'react-router-dom'
import { useContext } from 'react';
import UserContext from './UserContext';

function Front(){

    const nav=useNavigate();
    const loggedIn=useContext(UserContext);

    async function logoutUser(){
        const req=await fetch('/api/logoutUser', {
            method: 'POST'
        });
        if(req.ok){
            window.location.href='/';
        }
    }

    return (
        <div className='front' style={{backgroundImage: ` url(${BackgroundImage})`}}>
            <header>
                <h1>Booker</h1>
                {loggedIn ? (
                    <div className="profile-menu">
                        <img src={UserNoImage} id="user-avatar-logo" alt="user-avatar-logo" />
                        <div className="dropdown">
                            <button onClick={() => nav('/profile')}>My profile</button>
                            <button onClick={() => logoutUser()} id="logout">Logout</button>
                        </div>
                    </div>
                ) : (
                        <button id="login" onClick={() => nav('/login')}>
                            <img src={UserLogin} alt="user-no-avatar" width={18} />
                            Login
                        </button>
                )}
            </header>
            <div className='search'>
                <h2>Find your favourite barber</h2>
                <h4>Type location or name</h4>
                <form action="" onSubmit={e=>e.preventDefault()}>
                    <img src={SearchIcon} alt="search-icon" id='search-icon' />
                    <input type="text" size={40}/>
                </form>
            </div>
        </div>
    )
}

export default Front