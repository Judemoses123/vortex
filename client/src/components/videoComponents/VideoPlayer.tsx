import { FC, useEffect, useRef, useState, MouseEvent, ForwardedRef, forwardRef, useImperativeHandle } from "react";
import Hls from "hls.js";
import { motion, AnimatePresence } from "framer-motion";
import {
    Play,
    Pause,
    Volume2,
    Volume1,
    VolumeX,
    Maximize,
    Minimize,
    Settings,
    SkipBack,
    SkipForward,
    Check,
} from "lucide-react";

/* =========================
   TYPES
========================= */

interface VideoPlayerProps {
    src: string;
    availableResolutions: number[];
    defaultQuality: "AUTO" | number;
    autoPlay?: boolean;
    resumeAt?: number | null;
    onPlay?: () => void;
    onPause?: () => void;
    onEnded?: () => void;
    onTimeUpdate?: (currentTime: number) => void;
}

/* =========================
   MAIN PLAYER
========================= */

const VideoPlayer = forwardRef<HTMLVideoElement, VideoPlayerProps>(
    ({
        src,
        availableResolutions,
        defaultQuality,
        autoPlay = false,
        resumeAt,
        onPlay,
        onPause,
        onEnded,
        onTimeUpdate,
    }, externalRef) => {

        const videoRef = useRef<HTMLVideoElement | null>(null);
        const containerRef = useRef<HTMLDivElement | null>(null);
        const hlsRef = useRef<Hls | null>(null);
        const hideTimeout = useRef<number | null>(null);
        const resumeApplied = useRef(false);

        useImperativeHandle(externalRef, () => videoRef.current as HTMLVideoElement);

        const [ready, setReady] = useState(false);
        const [playing, setPlaying] = useState(autoPlay);
        const [currentTime, setCurrentTime] = useState(0);
        const [duration, setDuration] = useState(0);
        const [buffered, setBuffered] = useState(0);

        const [volume, setVolume] = useState(1);
        const [muted, setMuted] = useState(false);
        const [showVolumeSlider, setShowVolumeSlider] = useState(false);

        const [showControls, setShowControls] = useState(true);
        const [quality, setQuality] = useState<"AUTO" | number>(defaultQuality);
        const [showQualityModal, setShowQualityModal] = useState(false);

        const [isFullscreen, setIsFullscreen] = useState(false);

        /* =========================
           HLS
        ========================= */

        useEffect(() => {
            if (!videoRef.current) return;
            const video = videoRef.current;

            if (Hls.isSupported()) {
                const hls = new Hls({ capLevelToPlayerSize: true });
                hls.loadSource(src);
                hls.attachMedia(video);

                hls.on(Hls.Events.MANIFEST_PARSED, async () => {
                    setReady(true);

                    if (autoPlay) {
                        try {
                            await video.play();
                        } catch {
                            // Browser blocked autoplay — expected
                        }
                    }
                });
                hls.on(Hls.Events.LEVEL_LOADED, (_, data) => {
                    if (Number.isFinite(data.details?.totalduration)) {
                        setDuration(data.details.totalduration);
                    }
                });

                hlsRef.current = hls;
                return () => hls.destroy();
            }

        }, [src, autoPlay]);

        /* =========================
           RESUME
        ========================= */

        useEffect(() => {
            if (!videoRef.current || !ready || resumeApplied.current || resumeAt == null) return;
            videoRef.current.currentTime = resumeAt;
            resumeApplied.current = true;
        }, [resumeAt, ready]);

        /* =========================
           QUALITY
        ========================= */

        useEffect(() => {
            const hls = hlsRef.current;
            if (!hls) return;

            if (quality === "AUTO") {
                hls.currentLevel = -1;
                return;
            }

            const index = hls.levels.findIndex(l => l.height === quality);
            if (index !== -1) hls.currentLevel = index;
        }, [quality]);

        /* =========================
           FULLSCREEN
        ========================= */

        useEffect(() => {
            const handler = () => setIsFullscreen(!!document.fullscreenElement);
            document.addEventListener("fullscreenchange", handler);
            return () => document.removeEventListener("fullscreenchange", handler);
        }, []);

        /* =========================
           HELPERS
        ========================= */


        const clampTime = (t: number) => {
            if (!Number.isFinite(t)) return 0;
            return Math.min(Math.max(t, 0), duration);
        };

        /* =========================
          HELPERS
       ========================= */

        const togglePlay = async () => {
            if (!videoRef.current) return;
            videoRef.current.paused ? await videoRef.current.play() : videoRef.current.pause();
        };

        const seek = (time: number) => {
            if (videoRef.current) videoRef.current.currentTime = time;
        };

        const skip = (s: number) => {
            if (!videoRef.current || !duration) return;
            seek(Math.min(Math.max(videoRef.current.currentTime + s, 0), duration));
        };

        const toggleMute = () => {
            if (!videoRef.current) return;
            const m = !muted;
            videoRef.current.muted = m;
            setMuted(m);
        };

        const changeVolume = (v: number) => {
            if (!videoRef.current) return;
            videoRef.current.volume = v;
            videoRef.current.muted = v === 0;
            setVolume(v);
            setMuted(v === 0);
        };



        const toggleFullscreen = () => {
            if (!containerRef.current) return;
            document.fullscreenElement
                ? document.exitFullscreen()
                : containerRef.current.requestFullscreen();
        };

        const revealControls = () => {
            setShowControls(true);
            if (hideTimeout.current) clearTimeout(hideTimeout.current);
            hideTimeout.current = window.setTimeout(() => {
                if (playing) setShowControls(false);
            }, 3000);
        };

        const formatTime = (sec: number) => {
            if (!Number.isFinite(sec)) return "0:00";
            const m = Math.floor(sec / 60);
            const s = Math.floor(sec % 60);
            return `${m}:${s.toString().padStart(2, "0")}`;
        };


        const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

        useEffect(() => {
            const handleKeyDown = (e: KeyboardEvent) => {
                // Don't hijack typing
                const target = e.target as HTMLElement;
                if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
                if (!videoRef.current) return;

                switch (e.key.toLowerCase()) {
                    case " ":
                    case "k":
                        e.preventDefault();
                        togglePlay();
                        break;

                    case "arrowleft":
                        e.preventDefault();
                        skip(-5);
                        break;

                    case "j":
                        skip(-10);
                        break;

                    case "arrowright":
                        e.preventDefault();
                        skip(5);
                        break;

                    case "l":
                        skip(10);
                        break;

                    case "arrowup":
                        e.preventDefault();
                        changeVolume(Math.min(volume + 0.05, 1));
                        break;

                    case "arrowdown":
                        e.preventDefault();
                        changeVolume(Math.max(volume - 0.05, 0));
                        break;

                    case "m":
                        toggleMute();
                        break;

                    case "f":
                        toggleFullscreen();
                        break;

                    case "home":
                        seek(0);
                        break;

                    case "end":
                        if (Number.isFinite(duration)) seek(duration);
                        break;

                    default:
                        break;
                }
            };

            window.addEventListener("keydown", handleKeyDown);
            return () => window.removeEventListener("keydown", handleKeyDown);
        }, [volume, duration, playing]);



        /* =========================
           UI
        ========================= */

        return (
            <div
                ref={containerRef}
                className="relative w-full h-full bg-black"
                onMouseMove={revealControls}
            >
                <video
                    ref={videoRef}
                    className="w-full h-full object-contain"
                    playsInline
                    onClick={togglePlay}
                    onPlay={() => {
                        setPlaying(true);
                        onPlay?.();
                    }}
                    onPause={() => {
                        setPlaying(false);
                        onPause?.();
                    }}
                    onEnded={onEnded}
                    onTimeUpdate={() => {
                        if (!videoRef.current) return;

                        const t = videoRef.current.currentTime;
                        setCurrentTime(t);
                        onTimeUpdate?.(Math.floor(t));

                        if (
                            (!Number.isFinite(duration) || duration === 0) &&
                            Number.isFinite(videoRef.current.duration)
                        ) {
                            setDuration(videoRef.current.duration);
                        }
                    }}
                // onProgress={() => {
                //     if (!videoRef.current || videoRef.current.buffered.length === 0) return;
                //     setBuffered(videoRef.current.buffered.end(0));
                // }}
                // onLoadedMetadata={() => {
                //     if (!videoRef.current) return;
                //     if (Number.isFinite(videoRef.current.duration)) {
                //         setDuration(videoRef.current.duration);
                //     }
                // }}
                />

                {/* CENTER PLAY */}
                <AnimatePresence>
                    {!playing && showControls && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 flex items-center justify-center"
                        >
                            <button
                                onClick={togglePlay}
                                className="p-4 rounded-full bg-black/30 backdrop-blur-xl"
                            >
                                <Play className="w-14 h-14 text-white" />
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* CONTROLS */}
                <AnimatePresence>
                    {showControls && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute bottom-0 w-full p-4 bg-gradient-to-t from-black/70"
                        >
                            {/* PROGRESS */}
                            {/* PROGRESS */}
                            <div
                                className="relative h-2 bg-white/20 rounded cursor-pointer overflow-hidden"
                                onClick={(e: MouseEvent<HTMLDivElement>) => {
                                    if (!Number.isFinite(duration) || duration <= 0) return;

                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const percent = (e.clientX - rect.left) / rect.width;
                                    seek(percent * duration);
                                }}
                            >
                                {/* BUFFERED */}
                                <div
                                    className="absolute h-full bg-white/30"
                                    style={{
                                        width:
                                            Number.isFinite(duration) && duration > 0
                                                ? `${(buffered / duration) * 100}%`
                                                : "0%",
                                    }}
                                />

                                {/* PLAYED */}
                                <div
                                    className="absolute h-full bg-gradient-to-r from-[#ff5c34] via-[#ff5c34] to-[#a434dd]"
                                    style={{
                                        width:
                                            Number.isFinite(duration) && duration > 0
                                                ? `${(currentTime / duration) * 100}%`
                                                : "0%",
                                    }}
                                />
                            </div>


                            <div className="flex items-center justify-between mt-3 text-white">
                                {/* LEFT */}
                                <div className="flex items-center gap-2">
                                    <button onClick={() => skip(-10)} className="control-btn">
                                        <SkipBack />
                                    </button>
                                    <button onClick={togglePlay} className="control-btn">
                                        {playing ? <Pause /> : <Play />}
                                    </button>
                                    <button onClick={() => skip(10)} className="control-btn">
                                        <SkipForward />
                                    </button>
                                    <span className="text-sm">
                                        {formatTime(currentTime)} / {formatTime(duration)}
                                    </span>
                                </div>

                                {/* RIGHT */}
                                <div className="flex items-center gap-3 relative">
                                    {/* VOLUME */}
                                    <div
                                        className="relative flex items-center justify-center gap-2"
                                        onMouseEnter={() => setShowVolumeSlider(true)}
                                        onMouseLeave={() => setShowVolumeSlider(false)}
                                    >
                                        <button onClick={toggleMute} className="control-btn">
                                            <VolumeIcon />
                                        </button>

                                        <AnimatePresence>
                                            {showVolumeSlider && (
                                                <motion.input
                                                    initial={{ opacity: 0, width: 0 }}
                                                    animate={{ opacity: 1, width: 96 }}
                                                    exit={{ opacity: 0, width: 0 }}
                                                    transition={{ duration: 0.2, ease: "easeOut" }}
                                                    type="range"
                                                    min={0}
                                                    max={1}
                                                    step={0.01}
                                                    value={muted ? 0 : volume}
                                                    onChange={e => changeVolume(Number(e.target.value))}
                                                    className="absolute md:static h-1 accent-white cursor-pointer"
                                                />
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    {/* SETTINGS */}
                                    <button
                                        onClick={() => setShowQualityModal(v => !v)}
                                        className="control-btn"
                                    >
                                        <Settings />
                                    </button>

                                    <AnimatePresence>
                                        {showQualityModal && (
                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                className="absolute bottom-14 right-0 bg-black/80 backdrop-blur-xl rounded-xl p-3 w-36"
                                            >
                                                <button
                                                    onClick={() => setQuality("AUTO")}
                                                    className="flex items-center justify-between w-full py-1"
                                                >
                                                    Auto {quality === "AUTO" && <Check size={16} />}
                                                </button>
                                                {availableResolutions
                                                    .sort((a, b) => b - a)
                                                    .map(r => (
                                                        <button
                                                            key={r}
                                                            onClick={() => setQuality(r)}
                                                            className="flex items-center justify-between w-full py-1"
                                                        >
                                                            {r}p {quality === r && <Check size={16} />}
                                                        </button>
                                                    ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    <button onClick={toggleFullscreen} className="control-btn">
                                        {isFullscreen ? <Minimize /> : <Maximize />}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        );
    }
);

export default VideoPlayer;
