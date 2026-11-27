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

function App() {

  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    (async function checkIfLogged(){
        const req=await fetch('/api/checkIfLogged');
        if(!req.ok){
          setLoading(false)
        }
        else{
          setLoggedIn(true)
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
          <Login />
          <Footer/>
        </>
      )
    },
    {
      path: '/create',
      element: (
        <>
          <Create />
          <Footer/>
        </>
      )
    },
    {
      path: '/search',
      element: (
        <>
          <SearchResult />
          <Footer/>
        </>
      )
    }
  ]);
  
  return (
    <UserContext.Provider value={loggedIn}>
      <RouterProvider router={router} />
    </UserContext.Provider>
  )
}

export default App