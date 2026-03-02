import { FC, useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon } from "lucide-react";
import VideoCard from "./VideoCard";

interface Props {
    videos: any[];
}

const ContinueWatchingRow: FC<Props> = ({ videos }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollState = () => {
        const el = scrollRef.current;
        if (!el) return;

        setCanScrollLeft(el.scrollLeft > 0);
        setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };

    const scroll = (direction: "left" | "right") => {
        const el = scrollRef.current;
        if (!el) return;

        el.scrollBy({
            left: direction === "left"
                ? -el.clientWidth * 0.7
                : el.clientWidth * 0.7,
            behavior: "smooth",
        });
    };

    useEffect(() => {
        updateScrollState();

        const el = scrollRef.current;
        if (!el) return;

        el.addEventListener("scroll", updateScrollState);
        window.addEventListener("resize", updateScrollState);

        return () => {
            el.removeEventListener("scroll", updateScrollState);
            window.removeEventListener("resize", updateScrollState);
        };
    }, []);

    if (!videos.length) return null;

    return (
        <>
            {/* Header */}
            <div className="flex items-center gap-4 mb-4 px-6">
                <div className="p-2 bg-[#1f1f28] rounded-xl">
                    <ClockIcon className="w-4 h-4 text-[#ff8566]" />
                </div>
                <h2 className="text-zinc-200 text-2xl font-semibold">
                    Continue Watching
                </h2>
                <div className="flex-1 h-px bg-zinc-800" />
            </div>

            {/* Row */}
            <div className="relative">
                {/* Left scroll */}
                {canScrollLeft && (
                    <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center
                                    bg-gradient-to-r from-[#0b0b0f] to-transparent px-1">
                        <button
                            onClick={() => scroll("left")}
                            className="h-9 w-9 rounded-full flex items-center justify-center
                                       text-zinc-400 hover:text-white
                                       bg-[#1c1c2480] hover:bg-[#2a2a3480]
                                       backdrop-blur transition"
                        >
                            <ChevronLeftIcon />
                        </button>
                    </div>
                )}

                {/* Scroll container */}
                <div
                    ref={scrollRef}
                    className="flex gap-2 px-6 py-2 overflow-x-auto scroll-smooth
                               whitespace-nowrap scrollbar-hide"
                    style={{
                        WebkitOverflowScrolling: "touch",
                        scrollbarWidth: "none",
                    }}
                >
                    {videos.map(video => (
                        <div
                            key={video.videoId}
                            className="w-[60vw] md:w-[30vw] flex-shrink-0"
                        >
                            <VideoCard
                                video={video}
                                showProgress
                                grid="main"
                            />
                        </div>
                    ))}
                </div>

                {/* Right scroll */}
                {canScrollRight && (
                    <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center
                                    bg-gradient-to-l from-[#0b0b0f] to-transparent px-1">
                        <button
                            onClick={() => scroll("right")}
                            className="h-9 w-9 rounded-full flex items-center justify-center
                                       text-zinc-400 hover:text-white
                                       bg-[#1c1c2480] hover:bg-[#2a2a3480]
                                       backdrop-blur transition"
                        >
                            <ChevronRightIcon />
                        </button>
                    </div>
                )}
            </div>
        </>
    );
};

export default ContinueWatchingRow;
