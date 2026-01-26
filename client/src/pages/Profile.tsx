import { FC, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../utils/api";
import VideoGrid from "../components/videoComponents/VideoGrid";
import { FollowTheSigns } from "@mui/icons-material";
import { Fan, UserPlus } from "lucide-react";

const Profile: FC = () => {
    const { userId } = useParams<{ userId: string }>();

    const [user, setUser] = useState<any>(null);
    const [videos, setVideos] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    /* ===============================
       Fetch profile data
       =============================== */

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
            console.error("Failed to load profile", err);
            setError("Could not load profile");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, [userId]);

    /* ===============================
       UI states
       =============================== */

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[50vh] text-zinc-400">
                Loading profile…
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex justify-center items-center h-[50vh] text-red-500">
                {error}
            </div>
        );
    }

    if (!user) return null;

    /* ===============================
       Render
       =============================== */

    return (
        <main className="px-6 pt-4 pb-10 mx-auto max-w-7xl">
            {/* ================= PROFILE HEADER ================= */}
            <section className="flex flex-row justify-between items-start border border-zinc-700 backdrop-blur-sm bg-white/5 rounded-xl p-2">

                <div className="w-full flex flex-row p-2 gap-2">

                    <div className="w-14 md:w-36 h-14 md:h-36 object-cover aspect-square rounded-full overflow-hidden bg-zinc-700">
                        <img
                            src={
                                user.channelPictureUrl ||
                                "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y"
                            }
                            alt="Profile"
                            className="w-full h-full object-cover"
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <h1 className="text-4xl font-bold text-zinc-300">
                            {user.name}
                        </h1>

                        <div className="flex gap-3 text-sm text-zinc-400">
                            <span>{user.emailId}</span>
                            <span>•</span>
                            <span>1.1k Followers</span>
                        </div>
                    </div>
                </div>
                <button onClick={() => console.log(true)} className="p-2 rounded-md backdrop-blur-sm bg-gradient-to-tr from-[#ff8566] to-[#b870db] text-black m-4 flex flex-row px-4">
                    <UserPlus className="w-6 h-6 inline" />
                    <span className="ml-2">Follow</span>
                </button>
            </section>

            {/* ================= VIDEOS ================= */}
            <section className="mt-8">
                <div className="flex items-center gap-4 mb-4">
                    <h2 className="text-zinc-200 text-2xl font-semibold">
                        Videos
                    </h2>
                    <div className="flex-1 h-px bg-zinc-800" />
                </div>

                {videos.length === 0 ? (
                    <div className="text-zinc-500 text-sm">
                        No videos uploaded yet.
                    </div>
                ) : (
                    <VideoGrid grid="main" videos={videos} />
                )}
            </section>
        </main>
    );
};

export default Profile;
