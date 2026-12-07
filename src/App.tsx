import Front from './Front.tsx'
import './styles/main.css'
import Info from './Info.tsx'
import Footer from './Footer.tsx'
import Login from './Login.tsx'
import Create from './Create.tsx'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import SearchResult from './SearchResult.tsx'
import { useEffect, useState } from 'react'
import UserContext from './UserContext';
import VerifyEmail  from './VerifyEmail.tsx';
import Me from './Me.tsx'
import Sidebar from './Sidebar.tsx'
import Header from './Header.tsx'
import Settings from './Settings.tsx'
import ForgotPassword from './ForgotPassword.tsx'
import ResetPassword from './ResetPassword.tsx'
import CreateBusiness from './CreateBusiness.tsx'
import BusinessDashboard from './BusinessDashboard.tsx'

function App() {

  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loggedUserId, setLoggedUserId] = useState<string | null>(null);
  const [profile_image, setProfile_image]=useState<string | null>(null);

  useEffect(()=>{
    const path = window.location.pathname;

    if (
        path.startsWith('/verify-email/') ||
        path.startsWith('/create') || 
        path.startsWith('/search')
    ) {
        setLoading(false);
        return;
    }
    (async function checkIfLogged(){
        const req=await fetch('/api/checkIfLogged');
        if(!req.ok){
          setLoading(false)
        }
        else{
          const data=await req.json();
          
          setLoggedIn(true)
          setLoggedUserId(data.userId)
          setProfile_image(data.userId.profile_image)
          setLoading(false)
        }
    })();
  }, []);  
  
  if(loading){
    return null;
  }

  const router=createBrowserRouter([
    {
      path: '/',
      element: (
        <>
        <Front />
        <Info />
        <Footer />
        </>
      )
    },
    {
      path: '/login',
      element: (
        <>
          <Header/>
          <Login />
          <Footer/>
        </>
      )
    },
    {
      path: '/create',
      element: (
        <>
          <Header/>
          <Create />
          <Footer/>
        </>
      )
    },
    {
      path: '/search',
      element: (
        <>
          <Header/>
          <SearchResult />
          <Footer/>
        </>
      )
    },
    {
      path: '/verify-email/:hashedToken',
      element:(
        <>
          <Header/>
          <VerifyEmail/>
          <Footer/>
        </>
      )
    },
    {
    path: '/me',
    element: (
        <div className="page">
            <Header />

            <div className="page-layout">
                <Sidebar />
                <Me />
            </div>

            <Footer />
        </div>
        )
    },
    {
      path: '/settings',
      element: (
        <>
          <Header/>
          <div className="page-layout">
            <Sidebar/>
            <Settings/>
          </div>
          <Footer/>
        </>
      )
    },
    {
      path: '/forgotPassword',
      element: (
        <>
          <Header/>
          <ForgotPassword/>
          <Footer/>
        </>
      )
    },
    {
      path: '/resetPassword/:token',
      element: (
        <>
          <Header/>
          <ResetPassword/>
          <Footer/>
        </>
      )
    },
    {
      path: '/create-business',
      element: (
        <>
          <Header/>
          <div className="page-layout">
            <Sidebar/>
            <CreateBusiness/>
          </div>
          <Footer/>
        </>
      )
    },
    {
      path: '/business/dashboard',
      element: (
        <>
          <Header/>
          <div className="page-layout">
            <Sidebar/>
            <BusinessDashboard/>
          </div>
          <Footer/>
        </>
      )
    }
  ]);
  
  return (
    <UserContext.Provider value={{loggedIn, loggedUserId, profile_image}}>
      <RouterProvider router={router} />
    </UserContext.Provider>
  )
}

export default App