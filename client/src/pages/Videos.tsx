import { FC, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import VideoGrid from "../components/videoComponents/VideoGrid";
import api from "../utils/api";

const Videos: FC = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get("search")?.trim() || "";

    const [videos, setVideos] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!query) {
            setVideos([]);
            return;
        }

        fetchVideos(query);
    }, [query]);

    const fetchVideos = async (search: string) => {
        setLoading(true);
        setError(null);

        try {
            const res = await api.get("/videos", {
                params: { q: search },
            });
            setVideos(res.data);
        } catch (err) {
            console.error("Failed to fetch search results", err);
            setError("Could not load search results");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-6 pb-10 px-6">
            {/* HEADER */}
            <div className="flex items-center gap-4 mt-2">
                <h2 className="text-zinc-200 text-2xl font-semibold">
                    {query ? (
                        <>
                            Search results for{" "}
                            <span className="text-[#ff8566]">“{query}”</span>
                        </>
                    ) : (
                        "Search Videos"
                    )}
                </h2>
                <div className="flex-1 h-px bg-zinc-800" />
            </div>

            {/* STATES */}
            {loading && (
                <div className="text-zinc-400 text-sm">
                    Searching videos…
                </div>
            )}

            {error && (
                <div className="text-red-400 text-sm">
                    {error}
                </div>
            )}

            {!loading && !error && query && videos.length === 0 && (
                <div className="text-zinc-400 text-sm">
                    No videos found matching <span className="text-zinc-200">“{query}”</span>
                </div>
            )}

            {/* RESULTS */}
            {!loading && videos.length > 0 && (
                <VideoGrid grid="main" videos={videos} />
            )}
        </div>
    );
};

export default Videos;