import { FC, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/navigation/Navbar";
import TagsSection from "../components/selectionComponents/TagsSection";
import VideoGrid from "../components/videoComponents/VideoGrid";
import ReactMarkdown from "react-markdown";
import HlsPlayer from "react-hls-player";
import api from "../utils/api";
import VideoPlayer from "../components/videoComponents/VideoPlayer";
import { Clock, Eye, Menu, MoreHorizontal, MoreVertical, Share, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Link } from "react-router-dom";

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

  const [video, setVideo] = useState<WatchVideo | null>(null);
  const [status, setStatus] = useState<FetchStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [showDescription, setShowDescription] = useState(false);
  const [resumeAt, setResumeAt] = useState<number | null>(null);

  const [recommendations, setRecommendations] = useState<any[]>([]);

  const [selectedTag, setSelectedTag] = useState<string>("All");

  const [sessionId, setSessionId] = useState<string | null>(null);

  const hasResumedRef = useRef(false);

  const progressIntervalRef = useRef<number | null>(null);

  const playerRef = useRef<HTMLVideoElement | null>(null);

  /* ===============================
     Fetch watch data
     =============================== */

  const fetchWatchData = async (videoId: string) => {
    setStatus("loading");
    setError(null);

    try {
      const res = await api.get(`/watch/${videoId}`);
      setVideo(res.data);
      setStatus("success");
    } catch (err) {
      console.error("Failed to load video", err);
      setError("Could not load video");
      setStatus("error");
    }
  };

  const resumeWatch = async (videoId: string) => {
    try {
      const res = await api.post(`/watch/${videoId}/resume`);
      const { sessionId, lastWatchedSecond } = res.data;

      setSessionId(sessionId);
      setResumeAt(lastWatchedSecond > 0 ? lastWatchedSecond : null);
    } catch (err) {
      console.error("Failed to resume watch", err);
    }
  };


  const updateProgress = async () => {
    console.log("Updating progress...");
    console.log("Session ID:", sessionId);
    console.log("Player Ref:", playerRef.current);
    if (!playerRef.current || !sessionId) return;

    const currentTime = Math.floor(playerRef.current.currentTime);

    try {
      await api.patch(
        `/watch/session/${sessionId}/progress`,
        { lastWatchedSecond: currentTime }
      );
    } catch (err) {
      console.error("Failed to update progress", err);
    }
  };

  const startProgressTracking = () => {
    console.log("Starting progress tracking...");
    console.log(progressIntervalRef)
    if (progressIntervalRef.current) return;

    progressIntervalRef.current = window.setInterval(() => {
      updateProgress();
    }, 5000);
  };

  const stopProgressTracking = () => {
    console.log("Stopping progress tracking...");
    console.log(progressIntervalRef);
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  const fetchUpNext = async (tag?: string) => {
    try {
      let res;

      if (!tag || tag === "All") {
        res = await api.get(`/recommendations/${videoId}`);
      } else {
        res = await api.get("/videos", {
          params: {
            tags: tag,
            exclude: videoId,
            limit: 20,
          },
        });
      }

      setRecommendations(res.data);
    } catch (err) {
      console.error("Failed to fetch up next videos", err);
    }
  };


  const timeSince = (date: string) => {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);

    const intervals = [
      { label: "year", seconds: 31536000 },
      { label: "month", seconds: 2592000 },
      { label: "day", seconds: 86400 },
      { label: "hour", seconds: 3600 },
      { label: "minute", seconds: 60 }
    ];

    for (const i of intervals) {
      const count = Math.floor(seconds / i.seconds);
      if (count >= 1) return `${count} ${i.label}${count > 1 ? "s" : ""} ago`;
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


  useEffect(() => {
    return () => {
      if (sessionId) {
        updateProgress();
      }
    };
  }, []);

  useEffect(() => {
    if (!videoId) return;
    fetchUpNext(selectedTag);
  }, [videoId, selectedTag]);

  useEffect(() => {
    setSelectedTag("All");
  }, [videoId]);




  /* ===============================
     UI States
     =============================== */

  if (status === "loading") {
    return (
      <div className="w-screen h-screen flex items-center justify-center">
        <span className="text-lg font-semibold">Loading video…</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="w-screen h-screen flex items-center justify-center text-red-500">
        {error}
      </div>
    );
  }

  if (!video) return 'LOADING...';

  /* ===============================
     Render
     =============================== */

  return (

    <main className="flex flex-row w-full max-[640px]:flex-col">
      {/* ================= VIDEO COLUMN ================= */}
      <div className="p-4 w-full">
        {/* Player */}
        <div className="w-full aspect-video rounded-lg overflow-hidden">
          <VideoPlayer
            ref={playerRef}
            src={video.hlsUrl}
            availableResolutions={video.availableResolutions}
            defaultQuality={video.defaultQuality}
            autoPlay
            resumeAt={resumeAt}
            onPlay={() => {
              if (!sessionId) return;
              startProgressTracking();
            }}
            onPause={() => {
              stopProgressTracking();
              updateProgress();
            }}
            onEnded={async () => {
              stopProgressTracking();
              await updateProgress();
              if (sessionId) {
                await api.post(`/watch/session/${sessionId}/complete`);
                setSessionId(null);
              }
            }}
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
              <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <ThumbsUp size={16} />
                <span>
                  {video?.likeCount}
                </span>
              </button>
              <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <ThumbsDown size={16} />
              </button>
              <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <Share2 size={16} />
                <span>Share</span>
              </button>
              <button className="px-4 py-1.5 rounded-xl bg-zinc-800 flex flex-row gap-2 items-center justify-center text-zinc-300 flex-grow">
                <MoreVertical size={16} />
              </button>
            </div>
          </div>
          <div className="flex flex-row gap-4 items-center border border-zinc-700 rounded-xl p-4 backdrop-blur-lg bg-white/5">
            <Link to={`/profile/${video.userId}`} className="flex flex-row gap-4 items-center">
              <img
                src={video.channelPictureUrl}
                className="w-12 h-12 rounded-full object-cover"
                alt="channel"
              />
              <div className="flex flex-col">
                <span className="font-bold text-zinc-300">{video.channelName}</span>
                <span className="text-sm text-zinc-500">
                  {video?.channelFollowers} Followers
                </span>
              </div></Link>

            <button className="ml-auto px-4 py-2 rounded-xl bg-gradient-to-br from-[#ff8566] via-[#ff8566] to-[#b870db] text-black font-semibold text-sm">
              Follow
            </button>
          </div>
        </div>

        {/* Description */}
        <div
          className={` border border-zinc-700 text-zinc-400 rounded-xl backdrop-blur-lg bg-white/5 relative 
            }`}
        >
          <div className={`flex flex-row p-4 ${showDescription ? "" : "max-h-40 overflow-hidden"}`}>

            <ReactMarkdown>{video.description}</ReactMarkdown>
          </div>

          <button
            onClick={() => setShowDescription((v) => !v)}
            className="font-semibold text-sm w-full bg-zinc-800 px-4 py-2 rounded-b-xl hover:bg-zinc-700 transition-colors"
          >
            {showDescription ? "Show Less" : "Show More"}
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
            Up Next
          </h2>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>
        <VideoGrid grid="side" videos={recommendations} />
      </div>

    </main>
  );
};

export default Watch;
