import { FC, useEffect, useState } from "react";
import { NavLink, useNavigate, useNavigation } from "react-router-dom";
import VideoCallIcon from "@mui/icons-material/VideoCall";
import SearchIcon from "@mui/icons-material/Search";
import PauseIcon from "@mui/icons-material/Pause";
import { Margin } from "@mui/icons-material";
import YouTubeIcon from '@mui/icons-material/YouTube';
import { useDispatch, useSelector } from "react-redux";
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { BellDot, LayoutDashboard, LogOut, Plus, Search, User, User2 } from "lucide-react";
import { logout } from "../../store/Reducers/AuthReducer";
import api from "../../utils/api";
import getUserDetails from "../../store/AsyncThunk/getUserDetails";
import { AppDispatch } from "../../store/store";


const Navbar: FC = () => {
  const channelPictureUrl = useSelector((state: any) => state.auth.channelPictureUrl);
  const isLoggedIn = useSelector((state: any) => state.auth.isLoggedIn);
  const dispatch = useDispatch<AppDispatch>();

  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const res = await api.post("/auth/logout");
      dispatch(logout(null));
    }
    catch (err) {
      console.error("Logout failed", err);
    }
  }

  const [open, setOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  let searchDebounceTimeout: NodeJS.Timeout;
  const fetchSuggestions = async (q: string) => {
    if (!q || q.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    setLoadingSuggestions(true);

    try {
      const res = await api.get("/videos/suggestions", {
        params: { q }
      });
      setSuggestions(res.data);
    } catch (err) {
      console.error("Search suggestions failed", err);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleSearchInput = (value: string) => {
    setSearchQuery(value);
    setShowSuggestions(true);

    clearTimeout(searchDebounceTimeout);
    searchDebounceTimeout = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
  };

  useEffect(() => {
    dispatch(getUserDetails());
  }, [dispatch]);

  return (
    <nav className="flex justify-between px-4 py-3 items-center sticky mx-4 md:mx-6 my-4 rounded-xl top-4 backdrop-blur-2xl border border-zinc-800/25 bg-zinc-500/10 z-50">
      <NavLink to={"/"} className="flex items-center flex-row gap-2">
        <div className="bg-gradient-to-br from-[#ff8566]  to-[#b870db] rounded-xl h-10 w-10 flex items-center justify-center hover:rotate-180 transition-transform duration-300">
          <span className="font-bold">V</span>
        </div>
        <div className="hidden md:flex items-center text-xl font-[revert] font-bold bg-gradient-to-br from-[#ff8566] via-[#ff8566] to-[#b870db] bg-clip-text text-transparent ">Vortex</div>
      </NavLink>
      <div className="flex items-center gap-2 w-1/2 relative max-[640px]:hidden group">
        <Search className="absolute ml-2 text-zinc-400 group-focus:text-[#ff8566]" size={16} />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => handleSearchInput(e.target.value)}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setShowSuggestions(false);
              navigate(`/videos?search=${encodeURIComponent(searchQuery)}`);
            }
          }}
          placeholder="Search videos…"
          className="text-sm pl-10 pr-4 py-2 rounded-xl w-full text-zinc-100 focus:outline focus:outline-[#ff856680] shadow-sm bg-transparent backdrop-blur-md"
        />
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 bg-zinc-900 border border-zinc-800 rounded-b-xl z-50 text-sm text-white drop-shadow-lg">
            {loadingSuggestions && (
              <div className="px-3 py-2 text-zinc-400">Loading…</div>
            )}

            {suggestions.map((s: any) => (
              <div
                key={s.id}
                onMouseDown={() => {
                  navigate(`/watch/${s.id}`);
                }}
                className="px-3 py-2 cursor-pointer hover:bg-zinc-800 transition"
              >
                {s.title}
              </div>
            ))}

            {!loadingSuggestions && suggestions.length === 0 && (
              <div className="px-3 py-2 text-zinc-400">
                No suggestions
              </div>
            )}
          </div>
        )}

      </div>
      <div className="flex items-center gap-4">

        <div className="aspect-square flex md:hidden justify-center bg-gradient-to-br from-[#ff8566]  to-[#b870db] rounded-xl h-10 w-10 items-center">
          <Search />
        </div>
        <NavLink to={isLoggedIn ? "/upload" : "/accounts"}>
          <div className="aspect-square flex justify-center bg-gradient-to-br from-[#ff8566]  to-[#b870db] rounded-xl h-10 w-10 items-center">
            <Plus />
          </div>
        </NavLink>
        {/* <NavLink to={"/notifications"}>
          <div className="p-2 rounded-lg backdrop-blur-lg h-10 w-10 flex items-center justify-center">
            <BellDot className="text-zinc-400" />
          </div>
        </NavLink> */}
        <div className="relative group">
          {isLoggedIn ? (
            <button
              className="group"
              onClick={() => setOpen(!open)}
            >
              <div className="aspect-square flex justify-center bg-gradient-to-br from-[#ff8566]  to-[#b870db] rounded-xl h-10 w-10 items-center overflow-hidden p-0.5">
                <img
                  src={channelPictureUrl || "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y"}
                  alt="User profile"
                  className="h-full w-full object-cover rounded-xl"
                />
              </div>
            </button>
          ) : <NavLink to={"/accounts"}>
            <div className="p-2 rounded-lg backdrop-blur-lg h-10 w-10 flex items-center justify-center">
              <User2 className="text-zinc-400" />
            </div>
          </NavLink>}
          <div
            className={`
    absolute right-0 top-full pt-3 w-52 rounded-xl
    bg-zinc-900/95 backdrop-blur-xl border border-zinc-800 shadow-2xl

    opacity-0 scale-95 translate-y-1 pointer-events-none
    group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-hover:pointer-events-auto

    ${open ? "opacity-100 scale-100 translate-y-0 pointer-events-auto" : ""}

    transition-all duration-200 ease-out
  `}
          >


            {isLoggedIn ? (
              <>
                <NavLink
                  to="/me"
                  className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800/70"
                >
                  <User size={16} />
                  My Profile
                </NavLink>

                <NavLink
                  to="/studio"
                  className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800/70"
                >
                  <LayoutDashboard size={16} />
                  Studio
                </NavLink>

                <div className="h-px bg-zinc-800 mx-3" />

                <button
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-zinc-800/70"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/accounts"
                  className="block px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800/70"
                >
                  Sign in
                </NavLink>
              </>
            )}</div>
        </div>
      </div>
    </nav >
  );
}
export default Navbar;
