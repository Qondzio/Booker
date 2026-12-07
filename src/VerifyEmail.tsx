import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

function VerifyEmail(){

    const navigate = useNavigate();
    const {hashedToken}=useParams();
    const [verified, setVerified]=useState(false);

    useEffect(()=>{
        (async function verifyEmail(){
            const req=await fetch(`/api/verifyEmail/${hashedToken}`);

            if(req.ok){
                setVerified(true);
            }
        })();
        
    }, []);

    return(
        <>
            <div className='login' >
                <div className="email-sent">
                    {verified ? (
                        <>
                            <p>Email address has been verified. You can now login into your account.</p>
                            <button id="login-page" onClick={()=> navigate('/login')} style={{margin: '5px 0'}}>Go to login page</button>
                        </>
                    ) : (
                        <>
                            <p>Email verification link is invalid or expired. Please try to log in again into your account.</p>
                            <button id="login-page" onClick={()=> navigate('/login')} style={{margin: '5px 0'}}>Go to login page</button>
                        </>
                    )}
                </div>
            </div>
        </>
        
    )
}

export default VerifyEmail;