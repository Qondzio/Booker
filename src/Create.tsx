import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { validateForm } from "./validator/validate.ts";
import { ToastContainer, toast } from 'react-toastify';
import { Bounce } from "react-toastify/unstyled";
import LoadingIcon from '/loading-icon.svg';

function Create() {
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [secondName, setSecondName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [repeatPassword, setRepeatPassword] = useState('');
    const [loadingIcon, setLoadingIcon] = useState(false);
    const [emailSended, setEmailSended] = useState(false);

    const errors = validateForm(
        name,
        secondName,
        email,
        password,
        repeatPassword
    );

    const isFormEmpty =
    !name.trim() ||
    !secondName.trim() ||
    !email.trim() ||
    !password ||
    !repeatPassword;

    const hasErrors = Object.values(errors).some(
        error => error.some(message => message !== '')
    );

    async function createUser(){
        setLoadingIcon(true);
        const req=await fetch('/api/createUser', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                secondName,
                email,
                password
            })
        });
        if(!req.ok){
            const data=await req.json();
            toast.error(data.message, {
                style:{background: '#D60000'}
            });
            setLoadingIcon(false);
            return
        }
        else{

        }

    }

    return (
        <>
            <div id='header' style={{justifyContent: 'center'}}>
                <h1 onClick={()=> navigate('/')}>Booker</h1>
            </div>
            <div className='login'>
                {/* <form onSubmit={e => e.preventDefault()}>
                    <span>
                        <label htmlFor="name">Name</label>
                        <input
                            type="text"
                            name="name"
                            id="name"
                            onChange={e => setName(e.target.value)}
                        />

                        {name && errors.firstName.length > 0 &&
                            <div className="errors">
                                {errors.firstName.map((error, index) => (
                                    <p className="error-desc" key={index}>{error}</p>
                                ))}
                            </div>
                        }
                    </span>

                    <span>
                        <label htmlFor="second-name">Second name</label>
                        <input
                            type="text"
                            name="second-name"
                            id="second-name"
                            onChange={e => setSecondName(e.target.value)}
                        />

                        {secondName && errors.lastName.length > 0 &&
                            <div className="errors">
                                {errors.lastName.map((error, index) => (
                                    <p className="error-desc" key={index}>{error}</p>
                                ))}
                            </div>
                        }
                    </span>

                    <span>
                        <label htmlFor="email">Email</label>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            onChange={e => setEmail(e.target.value)}
                        />

                        {email && errors.email.length > 0 &&
                            <div className="errors">
                                {errors.email.map((error, index) => (
                                    <p className="error-desc" key={index}>{error}</p>
                                ))}
                            </div>
                        }
                    </span>

                    <span>
                        <label htmlFor="password">Password</label>
                        <input
                            type="password"
                            name="password"
                            id="password"
                            onChange={e => setPassword(e.target.value)}
                        />

                        {password && errors.password.length > 0 &&
                            <div className="errors">
                                {errors.password.map((error, index) => (
                                    <p className="error-desc" key={index}>{error}</p>
                                ))}
                            </div>
                        }
                    </span>

                    <span>
                        <label htmlFor="repeat-password">Repeat password</label>
                        <input
                            type="password"
                            name="repeat-password"
                            id="repeat-password"
                            onChange={e => setRepeatPassword(e.target.value)}
                        />

                        {repeatPassword && errors.repeatPassword.length > 0 &&
                            <div className="errors">
                                {errors.repeatPassword.map((error, index) => (
                                    <p className="error-desc" key={index}>{error}</p>
                                ))}
                            </div>
                        }
                    </span>

                    <span>
                        <button style={{width: 160, height: 28}} id={hasErrors || isFormEmpty ? 'login-form-disabled' : 'login-form'} type="submit" disabled={hasErrors || isFormEmpty} onClick={()=>createUser()}>
                            {loadingIcon ? (
                                <img src={LoadingIcon} alt="loading-icon" width={19}/>
                            ) : (
                                'Create an account'
                            )}
                        </button>

                        <p onClick={() => navigate('/login')}>
                            Already have an account
                        </p>
                    </span>
                </form> */}
                <div className="email-sent">
                    <p>We've sent a verification link to your email address. Please check your inbox and click the link to verify your Booker account.</p>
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
        </>
    );
}

export default Create;