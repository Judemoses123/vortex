import { useEffect, useState } from "react";
import Navbar from "../components/navigation/Navbar";
import Sidebar from "../components/navigation/Sidebar";
import api from "../utils/api";
import { Edit, User2 } from "lucide-react";
import VideoGrid from "../components/videoComponents/VideoGrid";
import EditProfileModal from "../components/UserComponents/EditProfileModal";
import { useSelector } from "react-redux";
import { NavLink } from "react-router-dom";


const MyProfile = () => {

    const isLoggedIn = useSelector((state: any) => state.auth.isLoggedIn);

    const userId = useSelector((state: any) => state.auth.userId);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [videos, setVideos] = useState([]);

    const fetchVideos = async () => {
        setLoading(true);
        setError(null);

        try {
            const res = await api.get(`/videos`, {
                params: { userId },
            });
            setVideos(res.data);
        } catch (err) {
            console.error("Failed to fetch search results", err);
            setError("Could not load search results");
        } finally {
            setLoading(false);
        }
    };

    const [showUpdateProfileModal, setShowUpdateProfileModal] = useState(false);

    const auth = useSelector((state: any) => state.auth);

    useEffect(() => {
        if (userId) {
            fetchVideos();
        }
    }, [userId]);

    return (
        <main className="px-6 pt-4 pb-10 mx-auto">
            {isLoggedIn ?
                <>
                    <section className="flex flex-row justify-between items-start border border-zinc-700 backdrop-blur-sm bg-white/5 rounded-xl p-2">
                        <div className="w-full flex flex-row items-center md:items-start p-2 gap-2">
                            <div className="w-14 md:w-36 h-14 md:h-36 object-contain aspect-square rounded-full overflow-hidden bg-zinc-700">
                                <img className="rounded-full object-cover overflow-hidden h-full w-full" src={auth?.channelPictureUrl || "/image/placeholder.png"} alt="Profile Pic" />
                            </div>
                            <div className="p-2 flex flex-col gap-2">
                                <div className="font-bold text-lg md:text-4xl  text-zinc-300">{auth?.name}</div>
                                <div className="text-sm flex flex-col md:flex-row gap-2  text-zinc-400">
                                    <span >{auth?.emailId}</span>
                                    {/* <span>1.1k Followers</span> */}
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setShowUpdateProfileModal(true)} className="p-2 rounded-md backdrop-blur-sm bg-white/10 hover:bg-white/20 m-4">
                            <Edit className="w-6 h-6 inline text-zinc-400" />
                        </button>
                    </section>
                    <section className="">
                        <div className="flex items-center gap-4 my-4">
                            <h2 className="text-zinc-200 text-2xl font-semibold">
                                My Videos
                            </h2>
                            <div className="flex-1 h-px bg-zinc-800" />
                        </div>
                        {videos.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24 border border-zinc-800/50 rounded-2xl bg-zinc-900/20">
                                <p className="text-zinc-500 text-sm font-medium">
                                    You haven't uploaded any videos yet.
                                </p>
                                <NavLink
                                    to="/upload"
                                    className="mt-4 px-4 py-2 rounded-lg font-medium
                bg-gradient-to-br from-[#ff8566] to-[#b870db]
                text-black hover:opacity-90 transition"
                                >
                                    Upload Your First Video
                                </NavLink>
                            </div>
                        ) : (
                            <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
                                <VideoGrid grid="main" videos={videos} />
                            </div>
                        )}
                    </section>
                    {
                        showUpdateProfileModal && (
                            <EditProfileModal onClose={() => setShowUpdateProfileModal(false)} />
                        )
                    }
                </>
                :
                <div className="px-4 py-4 flex flex-col items-center justify-center gap-3 max-w-lg mx-auto mt-20 bg-zinc-900/70 border border-zinc-800 rounded-lg">
                    <div className="text-sm text-zinc-400 leading-snug">
                        Sign in to follow creators, upload videos, and personalize your feed.
                    </div>

                    <NavLink
                        to="/accounts"
                        className="w-full text-center py-2 rounded-lg font-medium
               bg-gradient-to-br from-[#ff8566] to-[#b870db]
               text-black hover:opacity-90 transition"
                    >
                        Sign in
                    </NavLink>

                    <NavLink
                        to="/"
                        className="w-full text-center py-2 rounded-lg text-sm
               text-zinc-300 hover:bg-zinc-800 transition"
                    >
                        Explore without signing in
                    </NavLink>
                </div>
            }
        </main>
    )
}
export default MyProfile;