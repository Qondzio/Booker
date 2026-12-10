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
import Header from './Header.tsx'
import Settings from './Settings.tsx'
import CreateBusiness from './CreateBusiness.tsx'
import BusinessDashboard from './BusinessDashboard.tsx'
import BusinessEmployees from './BusinessEmployees.tsx'
import UserLayout from './ProfileLayout.tsx';
import OrderBooking from './OrderBooking.tsx';
import AddEmployee from './AddEmployee.tsx'
import EditEmployee from './EditEmployee.tsx'
import BusinessServices from './BusinessServices.tsx'
import BusinessWorkingHours from './BusinessWorkingHours.tsx'
import ConfirmBooking from './ConfirmBooking.tsx'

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
      path: '/business/:id',
      element: (
          <>
              <Header />
              <OrderBooking />
              <Footer />
          </>
      )
    },
    {
      path: '/confirmBooking',
      element: (
          <>
              <Header />
              <ConfirmBooking />
              <Footer />
          </>
      )
    },
    {
    element: <UserLayout />,
    children: [
        {
            path: '/me',
            element: <Me />
        },
        {
            path: '/settings',
            element: <Settings />
        },
        {
            path: '/create-business',
            element: <CreateBusiness />
        },
        {
            path: '/business/dashboard',
            element: <BusinessDashboard />
        },
        {
            path: '/business/employees',
            element: <BusinessEmployees />
        },
        {
            path: '/business/add-employee',
            element: <AddEmployee />
        },
        {
          path: 'business/edit-employee/:id',
          element: <EditEmployee />
        },
        {
          path: '/business/services',
          element: <BusinessServices/>
        },
        {
          path: '/business/working-hours',
          element: <BusinessWorkingHours/>
        },
    ]
},
  ]);
  
  return (
    <UserContext.Provider value={{loggedIn, loggedUserId, profile_image}}>
      <RouterProvider router={router} />
    </UserContext.Provider>
  )
}

export default App