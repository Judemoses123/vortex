import { NavLink } from "react-router-dom";
import {
    Home,
    Sparkles,
    Users2,
    Library,
    Menu
} from "lucide-react";

const navItems = [
    { label: "Home", to: "/", icon: Home },
    // { label: "Following", to: "/following", icon: Users2 },
    { label: "You", to: "/you", icon: Library },
];



const Sidebar = (props: any) => {
    return (
        <>
            {/* DESKTOP SIDEBAR */}
            <aside
                className="
          fixed left-0 top-0 h-screen w-20
          bg-[#121218]/90 backdrop-blur-md
          border-r border-zinc-800
          flex flex-col items-center
          py-4 gap-6
          z-50
          max-[640px]:hidden
        "
            >
                {/* Menu */}
                <NavLink to={"/"} className="bg-gradient-to-br from-[#ff8566]  to-[#b870db] rounded-xl h-10 w-10 flex items-center justify-center hover:rotate-180 transition-transform duration-300">
                    <span className="font-bold">V</span>
                </NavLink>

                {/* Nav */}
                <nav className="flex flex-col gap-2 w-full px-2">
                    {navItems.map(({ label, to, icon: Icon }) => (
                        <NavLink
                            key={label}
                            to={to}
                            className={({ isActive }) =>
                                `
                flex flex-col items-center gap-1
                py-3 rounded-xl
                text-[11px] font-medium
                transition-all
                ${isActive
                                    ? "bg-[#1f1f28] text-[#ff8566]"
                                    : "text-zinc-500 hover:text-zinc-200 hover:bg-[#1a1a22]"
                                }
              `
                            }
                        >
                            <Icon size={20} />
                            {label}
                        </NavLink>
                    ))}
                </nav>
            </aside>

            {/* MOBILE BOTTOM BAR */}
            <nav
                className="
          fixed bottom-0 left-0 right-0
          h-16
          bg-[#121218]/95 backdrop-blur-md
          border-t border-zinc-800
          flex items-center justify-around
          z-50
          min-[641px]:hidden
        "
            >
                {navItems.map(({ label, to, icon: Icon }) => (
                    <NavLink
                        key={label}
                        to={to}
                        className={({ isActive }) =>
                            `
              flex flex-col items-center gap-1
              text-[10px]
              transition-all
              ${isActive
                                ? "text-[#ff8566]"
                                : "text-zinc-500 hover:text-zinc-200"
                            }
            `
                        }
                    >
                        <Icon size={20} />
                        {label}
                    </NavLink>
                ))}
            </nav>
        </>
    );
};

export default Sidebar;
