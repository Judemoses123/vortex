import { FC, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../utils/api";
import VideoGrid from "../components/videoComponents/VideoGrid";
import { AlertCircle, LayoutGrid, Loader2Icon, UserPlus } from "lucide-react";

const Profile: FC = () => {
    const { userId } = useParams<{ userId: string }>();

    const [user, setUser] = useState<any>(null);
    const [videos, setVideos] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchProfile = async () => {
        if (!userId) return;
        setLoading(true);
        setError(null);

        try {
            const [userRes, videosRes] = await Promise.all([
                api.get(`/auth/user/${userId}`),
                api.get(`/videos`, { params: { userId } }),
            ]);
            setUser(userRes.data);
            setVideos(videosRes.data);
        } catch (err) {
            setError("Could not load profile");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, [userId]);

    if (loading) {
        return (
            <div className="flex flex-col justify-center items-center h-[60vh] text-zinc-500 gap-4">
                <Loader2Icon className="animate-spin w-6 h-6 text-zinc-400" />
                <span className="text-sm font-medium tracking-wide">Loading Profile</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col justify-center items-center h-[60vh] text-red-400 gap-2">
                <AlertCircle className="w-8 h-8 opacity-50" />
                <p>{error}</p>
            </div>
        );
    }

    if (!user) return null;

    return (
        <main className="px-4 md:px-8 pt-6 pb-16 mx-auto w-full">

            {/* ================= PROFILE HEADER ================= */}
            <section className="relative overflow-hidden border border-zinc-800 backdrop-blur-md bg-zinc-900/40 rounded-2xl p-4 md:p-6 mb-6">
                <div className="flex flex-col md:flex-row items-center md:items-center gap-6">

                    {/* Avatar Container */}
                    <div className="relative flex-shrink-0">
                        <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-2 border-zinc-700 bg-zinc-800 shadow-xl">
                            <img
                                src={user.channelPictureUrl || "/image/placeholder.png"}
                                alt="Profile"
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </div>

                    {/* Info Section */}
                    <div className="flex flex-col items-center md:items-start flex-1 min-w-0">
                        <h1 className="text-2xl md:text-4xl font-bold text-zinc-100 truncate w-full text-center md:text-left">
                            {user.name}
                        </h1>
                        <p className="text-zinc-500 text-sm mt-1 font-medium">
                            {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
                        </p>
                    </div>

                    {/* Action Section */}
                    {/* <div className="flex flex-shrink-0">
                        <button className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-black transition-all active:scale-95 bg-gradient-to-tr from-[#ff8566] to-[#b870db] hover:shadow-[0_0_20px_rgba(255,133,102,0.3)]">
                            <UserPlus size={20} />
                            <span>Follow</span>
                        </button>
                    </div> */}
                </div>
            </section>

            {/* ================= VIDEO FEED SECTION ================= */}
            <section>
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3 w-full">
                        <h2 className="text-zinc-200 text-2xl font-semibold">
                            Latest Uploads
                        </h2>
                        <div className="flex-grow h-px bg-zinc-800" />
                    </div>
                    <div className="hidden md:block flex-1 h-[1px] bg-zinc-800/60 ml-6" />
                </div>

                {videos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 border border-zinc-800/50 rounded-2xl bg-zinc-900/20">
                        <p className="text-zinc-500 text-sm font-medium">
                            No videos found on this channel.
                        </p>
                    </div>
                ) : (
                    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <VideoGrid grid="main" videos={videos} />
                    </div>
                )}
            </section>
        </main>
    );
};

export default Profile;