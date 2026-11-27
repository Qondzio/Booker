import './styles/searchresult.css'
import NoImage from './assets/no-image.png'
import { useNavigate } from 'react-router-dom';

function SearchResult(){

    const navigate=useNavigate();

    return(
        <>
            <div id="header" onClick={()=> navigate('/')}>
                <h1>Booker</h1>
                <button id='login'>Login</button>
            </div>
            <div className='search-container'>
                <h2>Search result for: </h2>
                <div className='search-result'>
                    <img src={NoImage} alt="shop-logo" />
                    <span>
                        <h3>Fryzjer Jana Pawła</h3>
                        <p>św. Jana z Dukli, 18, 37-300, Leżajsk</p>
                    </span>
                </div>
                <div className='search-result'>
                    <img src={NoImage} alt="shop-logo" />
                    <span>
                        <h3>Fryzjer Jana Pawła</h3>
                        <p>św. Jana z Dukli, 18, 37-300, Leżajsk</p>
                    </span>
                </div>
                <div className='search-result'>
                    <img src={NoImage} alt="shop-logo" />
                    <span>
                        <h3>Fryzjer Jana Pawła</h3>
                        <p>św. Jana z Dukli, 18, 37-300, Leżajsk</p>
                    </span>
                </div>
            </div>
        </>
    )
}

export default SearchResult;