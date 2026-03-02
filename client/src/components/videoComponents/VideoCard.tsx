import { Link } from "react-router-dom";

const VideoCard = (props: any) => {
    const { video, grid, showProgress } = props;

    const timeSince = (date: string) => {
        const timestamp = date?.endsWith("Z") ? date : date + "Z";
        const seconds = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
        const intervals = [
            { label: "year", seconds: 31536000 },
            { label: "month", seconds: 2592000 },
            { label: "day", seconds: 86400 },
            { label: "hour", seconds: 3600 },
            { label: "minute", seconds: 60 },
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
        return views || 0;
    };

    const isMain = grid === "main";

    return (
        <Link
            to={`/watch/${video.id || video.videoId}`}
            className={`flex w-full transition-all duration-200 hover:bg-white/5 rounded-xl overflow-hidden p-2 ${
                isMain ? "flex-col gap-3" : "flex-row gap-3 md:gap-4 p-2"
            }`}
        >
            {/* THUMBNAIL CONTAINER */}
            <div className={`relative flex-shrink-0 overflow-hidden rounded-xl bg-zinc-800 ${
                isMain ? "w-full aspect-video" : "w-32 md:w-48 aspect-video"
            }`}>
                <img
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    src={video.thumbnailUrl || "/image/placeholder.png"}
                    alt={video.videoTitle}
                />
                
                {/* Duration Tag */}
                {video.videoDuration && (
                    <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 text-[10px] md:text-xs font-medium text-white bg-black/80 backdrop-blur-sm rounded">
                        {Math.floor(video.videoDuration / 60)}:{String(video.videoDuration % 60).padStart(2, '0')}
                    </span>
                )}

                {/* Progress Bar */}
                {showProgress && video.lastWatchedSecond && (
                    <div className="absolute bottom-0 h-1 w-full bg-zinc-700">
                        <div
                            className="h-full bg-gradient-to-r from-[#ff8566] to-[#b870db]"
                            style={{ width: `${(video.lastWatchedSecond / video.videoDuration) * 100}%` }}
                        />
                    </div>
                )}
            </div>

            {/* CONTENT INFO */}
            <div className={`flex gap-3 min-w-0 ${isMain ? "px-2 pb-4" : "flex-1 py-1"}`}>
                {/* Avatar (Only in main view) */}
                {isMain && (
                    <Link to={`/profile/${video.userId}`} className="flex-shrink-0 mt-1">
                        <img
                            className="w-9 h-9 rounded-full object-cover border border-zinc-800"
                            src={video.channelPictureUrl || "/image/placeholder.png"}
                            alt=""
                        />
                    </Link>
                )}

                <div className="flex flex-col min-w-0 overflow-hidden">
                    <h3 className={`font-semibold text-zinc-100 leading-tight line-clamp-2 ${isMain ? "text-base" : "text-sm md:text-base"}`}>
                        {video.videoTitle}
                    </h3>
                    
                    <div className="mt-1 flex flex-col">
                        <span className="text-zinc-500 text-xs md:text-sm hover:text-zinc-300 transition-colors truncate">
                            {video.channelName}
                        </span>
                        
                        <div className="flex items-center text-zinc-500 text-[11px] md:text-xs mt-0.5">
                            <span>{formatViews(video.viewCount)} views</span>
                            <span className="mx-1">•</span>
                            <span>{timeSince(video.uploadedAt)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default VideoCard;