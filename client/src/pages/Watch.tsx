import { FC, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";  // ← Add useNavigate for redirects
import Navbar from "../components/navigation/Navbar";
import TagsSection from "../components/selectionComponents/TagsSection";
import VideoGrid from "../components/videoComponents/VideoGrid";
import ReactMarkdown from "react-markdown";
import HlsPlayer from "react-hls-player";
import api from "../utils/api";
import VideoPlayer from "../components/videoComponents/VideoPlayer";
import { Clock, Eye, Menu, MoreHorizontal, MoreVertical, Share, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { motion } from "framer-motion";

/* ===============================
   Types
   =============================== */

interface WatchVideo {
  videoId: number;
  title: string;
  description: string;
  likeCount: string;
  dislikeCount: string;

  userId: number;
  channelName: string;
  channelPictureUrl: string;
  channelFollowers: string;
  hlsUrl: string;
  viewCount: number;
  uploadedAt: string;

  availableResolutions: number[];
  defaultQuality: "AUTO" | number;
}

type FetchStatus = "idle" | "loading" | "success" | "error";

/* ===============================
   Component
   =============================== */

const Watch: FC = () => {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();  // ← For redirecting to login

  const [video, setVideo] = useState<WatchVideo | null>(null);
  const [status, setStatus] = useState<FetchStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [privateRequiresLogin, setPrivateRequiresLogin] = useState(false);  // ← New: for 401 private
  const [unauthorized, setUnauthorized] = useState(false);  // ← New: for 403 not owner
  const [showDescription, setShowDescription] = useState(false);
  const [resumeAt, setResumeAt] = useState<number | null>(null);

  const [recommendations, setRecommendations] = useState<any[]>([]);

  const [selectedTag, setSelectedTag] = useState<string>("All");

  const [sessionId, setSessionId] = useState<string | null>(null);

  // the interval and the cleanup run with old closures, so they read the session from here
  const sessionIdRef = useRef<string | null>(null);
  // last known position, the player ref is already gone when the page unmounts
  const lastTimeRef = useRef<number | null>(null);

  const hasResumedRef = useRef(false);

  const progressIntervalRef = useRef<number | null>(null);

  const playerRef = useRef<HTMLVideoElement | null>(null);

  const clipboard = navigator.clipboard;

  /* ===============================
     Fetch watch data
     =============================== */

  const fetchWatchData = async (videoId: string) => {
    setStatus("loading");
    setError(null);
    setPrivateRequiresLogin(false);
    setUnauthorized(false);

    try {
      const token = localStorage.getItem("token");  // ← Get token from storage (adjust key if different)

      const res = await api.get(`/watch/${videoId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},  // ← Send token if logged in
      });
      setVideo(res.data);
      setStatus("success");
    } catch (err: any) {
      console.error("Failed to load video", err);

      // Handle specific errors from backend
      if (err.response?.status === 401) {
        setPrivateRequiresLogin(true);  // "its private, sign in to watch"
        setStatus("error");
      } else if (err.response?.status === 403) {
        setUnauthorized(true);  // "youre not authorized to watch this"
        setStatus("error");
      } else {
        setError(err.response?.data?.message || "Could not load video");
        setStatus("error");
      }
    }
  };

  const resumeWatch = async (videoId: string) => {
    try {
      const token = localStorage.getItem("token");  // ← Send token here too

      const res = await api.post(`/watch/${videoId}/resume`, {}, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const { sessionId, lastWatchedSecond } = res.data;

      sessionIdRef.current = sessionId;
      setSessionId(sessionId);
      setResumeAt(lastWatchedSecond > 0 ? lastWatchedSecond : null);
    } catch (err) {
      console.error("Failed to resume watch", err);
    }
  };


  const updateProgress = async () => {
    const id = sessionIdRef.current;
    if (!playerRef.current || !id) return;

    const currentTime = Math.floor(playerRef.current.currentTime);
    lastTimeRef.current = currentTime;

    try {
      await api.patch(
        `/watch/session/${id}/progress`,
        { lastWatchedSecond: currentTime }
      );
    } catch (err) {
      console.error("Failed to update progress", err);
    }
  };

  // when leaving the page (or closing the tab) axios can get cancelled, keepalive lets the request finish
  const saveProgressOnLeave = () => {
    const id = sessionIdRef.current;
    const time = playerRef.current ? Math.floor(playerRef.current.currentTime) : lastTimeRef.current;
    if (!id || time == null) return;

    fetch(`${api.defaults.baseURL}/watch/session/${id}/progress`, {
      method: "PATCH",
      keepalive: true,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lastWatchedSecond: time }),
    }).catch(() => { });
  };

  const startProgressTracking = () => {
    if (progressIntervalRef.current) return;

    // keep the position every second, send it every 5
    let ticks = 0;
    progressIntervalRef.current = window.setInterval(() => {
      if (playerRef.current) lastTimeRef.current = Math.floor(playerRef.current.currentTime);
      ticks += 1;
      if (ticks % 5 === 0) updateProgress();
    }, 1000);
  };

  const stopProgressTracking = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const fetchUpNext = async (tag?: string) => {
    try {
      // latest videos for now, recommendations come back once they're reworked
      const res = await api.get("/videos/latest", {
        params: {
          tag: tag && tag !== "All" ? tag : undefined,
          exclude: videoId,
          limit: 20,
        },
      });

      setRecommendations(res.data);
    } catch (err) {
      console.error("Failed to fetch up next videos", err);
    }
  };


  const timeSince = (date: string) => {
    const timestamp = date?.endsWith("Z") ? date : date + "Z";

    const seconds = Math.floor(
      (Date.now() - new Date(timestamp).getTime()) / 1000
    );

    const intervals = [
      { label: "year", seconds: 31536000 },
      { label: "month", seconds: 2592000 },
      { label: "day", seconds: 86400 },
      { label: "hour", seconds: 3600 },
      { label: "minute", seconds: 60 },
    ];

    for (const i of intervals) {
      const count = Math.floor(seconds / i.seconds);
      if (count >= 1)
        return `${count} ${i.label}${count > 1 ? "s" : ""} ago`;
    }

    return "just now";
  };

  const formatViews = (views: number) => {
    if (views >= 1_000_000) return (views / 1_000_000).toFixed(1) + "M";
    if (views >= 1_000) return (views / 1_000).toFixed(1) + "K";
    return views;
  };

  useEffect(() => {
    if (!videoId) return;
    fetchWatchData(videoId);
    resumeWatch(videoId);
  }, [videoId]);


  // save where we were when switching to another video or leaving the page
  useEffect(() => {
    return () => {
      stopProgressTracking();
      saveProgressOnLeave();
      sessionIdRef.current = null;
      lastTimeRef.current = null;
    };
  }, [videoId]);

  useEffect(() => {
    window.addEventListener("pagehide", saveProgressOnLeave);
    return () => window.removeEventListener("pagehide", saveProgressOnLeave);
  }, []);

  useEffect(() => {
    if (!videoId) return;
    fetchUpNext(selectedTag);
  }, [videoId, selectedTag]);

  useEffect(() => {
    setSelectedTag("All");
  }, [videoId]);

  if (status === "loading") {
    return (
      <div className="w-screen h-screen flex items-center justify-center">
        <span className="text-lg font-semibold text-gray-500">Loading video…</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center text-center gap-4 p-4">
        {/* Custom UI for private requiring login */}
        {privateRequiresLogin && (
          <>
            <h2 className="text-2xl font-bold text-zinc-300">This video is private</h2>
            <p className="text-zinc-500">Sign in to watch it.</p>
            <button
              onClick={() => navigate(`/accounts?redirect=/watch/${videoId}`)}  // ← Redirect with resume
              className="px-6 py-2 rounded-xl bg-gradient-to-br from-[#ff8566] to-[#b870db] text-black font-semibold"
            >
              Sign In
            </button>
          </>
        )}

        {/* Custom UI for unauthorized (not owner) */}
        {unauthorized && (
          <>
            <h2 className="text-2xl font-bold text-zinc-300">Access Denied</h2>
            <p className="text-zinc-500">You are not authorized to watch this video.</p>
            <button
              onClick={() => navigate('/')}  // ← Go home or browse
              className="px-6 py-2 rounded-xl bg-zinc-800 text-zinc-300"
            >
              Browse Other Videos
            </button>
          </>
        )}

        {/* Generic fallback error */}
        {!privateRequiresLogin && !unauthorized && (
          <p className="text-red-500">{error}</p>
        )}
      </div>
    );
  }

  if (!video) return 'LOADING...';

  return (

    <main className="flex flex-row w-full max-[640px]:flex-col">
      {/* ================= VIDEO COLUMN ================= */}
      <div className="p-4 w-full md:w-2/3">
        {/* Player */}
        <div className="w-full aspect-video rounded-lg overflow-hidden">
          <VideoPlayer
            key={video.videoId}
            ref={playerRef}
            src={video.hlsUrl}
            availableResolutions={video.availableResolutions}
            defaultQuality={video.defaultQuality}
            autoPlay
            resumeAt={resumeAt}
            onPlay={() => {
              // autoplay can start before the resume call returns, updateProgress waits for the session
              startProgressTracking();
            }}
            onPause={() => {
              stopProgressTracking();
              updateProgress();
            }}
            onEnded={async () => {
              stopProgressTracking();
              await updateProgress();
              const id = sessionIdRef.current;
              if (id) {
                await api.post(`/watch/session/${id}/complete`);
                sessionIdRef.current = null;
                setSessionId(null);
              }
            }}
            upNext={recommendations.length > 0 && recommendations[0]}
          />


        </div>



        {/* Metadata */}
        <div className="flex flex-col gap-4 my-4 ">
          <h1 className="font-bold text-2xl text-zinc-300">{video?.title}</h1>
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex flex-row gap-2 items-center justify-between md:justify-start mb-4 md:mb-0 w-full">
              <div className="flex flex-row items-center">
                <Eye className="inline-block mr-2 text-zinc-500" size={16} />
                <span className="text-zinc-500">{formatViews(video.viewCount)} views</span>
              </div>
              <div className="flex flex-row items-center">
                <Clock className="inline-block mr-2 text-zinc-500" size={16} />
                <span className="text-zinc-500">{timeSince(video.uploadedAt)}</span>
              </div>
            </div>
            <div className="flex flex-row gap-2 items-stretch w-full md:w-auto justify-between">
              {/* <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <ThumbsUp size={16} />
                <span>
                  {video?.likeCount}
                </span>
              </button>
              <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <ThumbsDown size={16} />
              </button> */}
              <button onClick={() => {
                clipboard.writeText(window.location.href);
                toast.success("Video URL copied to clipboard!");
              }} className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <Share2 size={16} />
                <span>Share</span>
              </button>
              {/* <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <MoreVertical size={16} />
              </button> */}
            </div>
          </div>
          <div className="flex flex-row gap-4 items-center border border-zinc-700 rounded-xl p-4 backdrop-blur-lg bg-white/5">
            <Link to={`/profile/${video.userId}`} className="flex flex-row gap-4 items-center">
              <img
                src={video.channelPictureUrl || "/image/placeholder.png"}
                className="w-12 h-12 rounded-full object-cover"
                alt="channel"
              />
              <div className="flex flex-col">
                <span className="font-bold text-zinc-300">{video.channelName}</span>
                {/* <span className="text-sm text-zinc-500">
                  {video?.channelFollowers} Followers
                </span> */}
              </div></Link>

            {/* <button className="ml-auto px-4 py-2 rounded-xl bg-gradient-to-br from-[#ff8566] via-[#ff8566] to-[#b870db] text-black font-semibold text-sm">
              Follow
            </button> */}
          </div>
        </div>

        {/* Description */}
        <div className="group relative border border-zinc-800 rounded-2xl backdrop-blur-md bg-zinc-900/30 overflow-hidden transition-all duration-300 hover:border-zinc-700">
          <div
            className={`px-5 pt-5 pb-2 transition-all duration-500 ease-in-out ${showDescription ? "max-h-[2000px]" : "max-h-32"
              } overflow-hidden relative`}
          >
            {video.description ? (
              <ReactMarkdown
                className="text-zinc-300 text-sm leading-relaxed break-words"
                components={{
                  // Custom Link Styling
                  a: ({ node, ...props }) => (
                    <a
                      {...props}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#ff8566] font-medium hover:underline transition-all"
                    />
                  ),
                  // Clean Header Styling
                  h1: ({ node, ...props }) => <h1 {...props} className="text-lg font-bold text-zinc-100 mt-4 mb-2" />,
                  h2: ({ node, ...props }) => <h2 {...props} className="text-md font-semibold text-zinc-100 mt-3 mb-1" />,
                  // Better Code Blocks
                  code: ({ node, inline, children, ...props }: any) => (
                    inline
                      ? <code {...props} className="bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-200 text-xs">{children}</code>
                      : <code {...props} className="block bg-zinc-950 p-3 rounded-lg border border-zinc-800 my-2 text-zinc-300 overflow-x-auto">{children}</code>
                  ),
                  // Fix Line Breaks
                  p: ({ node, ...props }) => <p {...props} className="mb-3 last:mb-0" />,
                  ul: ({ node, ...props }) => <ul {...props} className="list-disc ml-5 mb-3 space-y-1" />,
                }}
              >
                {video.description}
              </ReactMarkdown>
            ) : (
              <p className="text-zinc-600 italic text-sm py-2">No description provided for this video.</p>
            )}

            {/* The Gradient Fade Out for "Show More" */}
            {!showDescription && video.description && (
              <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-zinc-900/90 to-transparent pointer-events-none" />
            )}
          </div>

          <button
            onClick={() => setShowDescription((v) => !v)}
            className="relative flex items-center justify-center gap-2 w-full py-3 text-xs font-bold uppercase tracking-widest text-zinc-400 bg-zinc-900/50 hover:bg-zinc-800 hover:text-zinc-200 transition-all border-t border-zinc-800/50"
          >
            <span className="relative z-10">
              {showDescription ? "Read Less" : "Read Full Description"}
            </span>
            {/* Subtle icon indicator */}
            <motion.span
              animate={{ rotate: showDescription ? 180 : 0 }}
              className="inline-block"
            >
              ↓
            </motion.span>
          </button>
        </div>
      </div>

      {/* ================= SIDEBAR ================= */}
      <div className="p-4 w-1/3 max-[640px]:w-full shrink-0">
        <TagsSection
          selected={selectedTag}
          onSelect={(tag) => {
            setSelectedTag(tag);
          }}
        />
        <div className="flex items-center gap-4 mx-2 md:mx-4 my-4">
          <h2 className="text-zinc-200 text-lg font-semibold">
            Latest
          </h2>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>
        <VideoGrid grid="side" videos={recommendations} />
      </div>

    </main>
  );
};

export default Watch;
