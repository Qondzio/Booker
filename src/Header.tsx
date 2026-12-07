import { useNavigate } from "react-router-dom";
import './styles/header.css'

function Header(){

    const navigate=useNavigate();
    
    return(
        <header>
            <h1 onClick={() => navigate('/')}>Booker</h1>
        </header>
    )
}

export default Header;