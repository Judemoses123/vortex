import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/navigation/Sidebar";
import Navbar from "../components/navigation/Navbar";

const MainLayout = () => {
    const location = useLocation();

    return (
        <div className="h-screen w-screen flex overflow-hidden bg-[#0b0b0f]">
            <Sidebar location={location.pathname} />
            <div className="md:ml-20 flex-1 flex flex-col overflow-hidden">
                <main className="flex-1 overflow-y-auto overflow-x-hidden">
                    <Navbar />
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default MainLayout;
