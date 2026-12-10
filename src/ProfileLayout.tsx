import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

function UserLayout() {
    return (
        <>
            <Header />
            <div className="page-layout">
                <Sidebar />
                <Outlet />
            </div>
            <Footer />
        </>
    );
}

export default UserLayout;