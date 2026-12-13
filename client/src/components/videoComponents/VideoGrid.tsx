import VideoCard from "./VideoCard";

const VideoGrid = (props: any) => {
    return (<main className="w-[100%] flex flex-row h-min relative">
        <section className={` ${props.grid == 'main' ? "grid-cols-4 gap-2" : "grid-cols-1 gap-2"} mb-10 h-auto grid max-[640px]:grid-cols-1 w-full p-2 py-2  grow-[1] max-[640px]:p-0 `}>
            {props.videos?.map((video: any) => {
                return (
                    <VideoCard key={video.id} grid={props.grid} video={video} />
                )
            })}

        </section>
    </main>)
}
export default VideoGrid;