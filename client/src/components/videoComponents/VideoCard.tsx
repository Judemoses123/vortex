import { Link } from "react-router-dom";

const VideoCard = (props: any) => {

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



    return (
        <Link
            to={`/watch/${props.video.id || props.video.videoId}`}
            className={`flex p-2 w-full rounded-lg  max-[640px]:p-0 ${props.grid == "main" ? "flex-col" : "flex-row h-28 gap-4"} `}
        >
            <div className={`relative group aspect-video h-full overflow-hidden rounded-2xl`}>
                <img
                    className="aspect-video object-contain border-b rounded-2xl hover:scale-105 transition-transform duration-200 ease-in-out"
                    src={props.video.thumbnailUrl}
                    alt=""
                />
                <span className="absolute bottom-1 right-1 z-[2] text-sm text-white bg-[#000000a1] pl-1 pr-1 rounded-md">
                    {props.video.videoLength}
                </span>
                {
                    props.showProgress && (
                        <div className="absolute bottom-0 h-1 w-full bg-gray-300 rounded-b-lg mt-1">
                            <div
                                className="h-1 bg-gradient-to-r from-[#ff8566] via-[#ff8566] to-[#b870db] saturate-150 rounded-b-lg"
                                style={{ width: `${(props.video?.lastWatchedSecond / props.video?.videoLengthSeconds) * 100}%` }}
                            ></div>
                        </div>
                    )
                }
            </div>
            <div className={`flex flex-row gap-3 ${props.grid == "side" ? "p-0" : "p-3"}`}>
                <div className={`w-9 ${props.grid == "side" && 'hidden'}`}>
                    <Link to={`/profile/${props.video.userId}`}>
                        <img
                            className="w-9 aspect-square rounded-full object-cover"
                            src={props.video.channelPictureUrl}
                            alt=""
                        />
                    </Link>

                </div>
                <div className="whitespace-normal">
                    <div className="w-full flex flex-col">
                        <div className={`text-[14px] text-zinc-300 text-sm`}>
                            {props.video?.videoTitle}

                        </div>
                        <span className={`text-[12px] text-zinc-500`}>{props.video.channelName}</span>
                    </div>
                    <div className={`flex flex-row justify-start text-zinc-500 text-[12px]`}>
                        <span>{formatViews(props.video.viewCount)} views</span>
                        <span>&nbsp;&#x2022;&nbsp;</span>
                        <span>{timeSince(props.video.uploadedAt)}</span>
                    </div>
                </div>

            </div>
        </Link>
    );
};

export default VideoCard;

