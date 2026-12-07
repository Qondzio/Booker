import { useLocation, useNavigate } from 'react-router-dom';
import './styles/login.css'
import { useEffect, useState } from 'react';
import { Bounce, toast, ToastContainer } from 'react-toastify';
import LoadingIcon from '/loading-icon.svg';

function Login(){

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loadingIcon, setLoadingIcon] = useState(false);
    const [verifiedError, setVerifiedError]=useState(false);
    
    
    const navigate=useNavigate();
    const location=useLocation();

    useEffect(()=>{
        if(location.state?.registered){
            toast.success('User created! You can now login.', {
                style:{background: 'green'}
            })
            navigate('/login', {
                replace: true,
                state: null
            });
        }
    }, []);

    async function loginUser(){
        setLoadingIcon(true);
        const req=await fetch('/api/loginUser', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        if(!req.ok){
            const data=await req.json()
            if (data.code === 'EMAIL_NOT_VERIFIED') {
                setVerifiedError(true);
                setLoadingIcon(false);
                return
            }
            toast.error(data.message, {
                style:{background: '#D60000'}
            });
            setLoadingIcon(false)
            return
        }
        else{
            window.location.href= '/';
        }
        
    }

    return(
        <>
            <div className='login'>
            {verifiedError ? (
                <div className="email-sent">
                    <p>Email address has not been verified. We just sent a new verification link on your email address. Please click on that link in order to verify your account.</p>
                </div>
            ) : (
                <form onSubmit={(e)=>e.preventDefault()}>
                    <span>
                        <label htmlFor="email">Email</label>
                        <input type="text" name='email' id='email' onChange={e=> setEmail(e.target.value)}/>
                    </span>
                    <span>
                        <label htmlFor="password">Password</label>
                        <input type="password" name='password' id='password' onChange={e=> setPassword(e.target.value)}/>
                    </span>
                    <span>
                        <button id='login-form' onClick={()=>loginUser()} style={{width: 70, height:30}}>
                            {loadingIcon ? (
                                <img src={LoadingIcon} alt="loading-icon" width={19}/>
                            ) : (
                                'Login'
                            )}
                        </button>
                        <p onClick={()=>navigate('/forgotPassword')}>Forgot password?</p>
                        <p onClick={()=>navigate('/create')}>Don't have an account yet?</p>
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
        </>
        
        
    )
}

export default Login;