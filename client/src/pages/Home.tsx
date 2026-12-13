import { FC, useEffect, useState } from "react";
import TagsSection from "../components/selectionComponents/TagsSection";
import VideoGrid from "../components/videoComponents/VideoGrid";
import ContinueWatchingRow from "../components/videoComponents/ContinueWatchingRow";
import { useDispatch } from "react-redux";
import getUserDetails from "../store/AsyncThunk/getUserDetails";
import { AppDispatch } from "../store/store";
import api from "../utils/api";

const Home: FC = () => {
  const dispatch = useDispatch<AppDispatch>();

  const [videos, setVideos] = useState<any[]>([]);
  const [continueWatching, setContinueWatching] = useState<any[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>("All");

  useEffect(() => {
    fetchVideos();
    fetchContinueWatching();
  }, []);

  // refetch when tag changes
  useEffect(() => {
    fetchVideos();
  }, [selectedTag]);

  const fetchVideos = async () => {
    try {
      const params: any = {};

      if (selectedTag !== "All") {
        params.tag = selectedTag;
      }

      // newest videos for now, recommendations come back once they're reworked
      const res = await api.get("/videos/latest", { params });
      setVideos(res.data);
    } catch (err) {
      console.error("Failed to fetch videos", err);
    }
  };

  const fetchContinueWatching = async () => {
    try {
      const res = await api.get("/watch/continue");
      setContinueWatching(res.data);
    } catch (err) {
      console.error("Failed to fetch continue watching", err);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* TAGS */}
      <TagsSection
        selected={selectedTag}
        onSelect={setSelectedTag}
      />

      {/* CONTINUE WATCHING */}
      {selectedTag === "All" && continueWatching.length > 0 && (
        <section className="">
          <ContinueWatchingRow videos={continueWatching} />
        </section>
      )}

      {/* VIDEO FEED */}
      <section className="px-4 md:px-6">
        <div className="flex items-center gap-4 mb-4">
          <h2 className="text-zinc-200 text-2xl font-semibold capitalize">
            {selectedTag === "All"
              ? "Latest"
              : `${selectedTag}`}
          </h2>
          <div className="flex-1 h-px bg-zinc-800" />
        </div>

        <VideoGrid grid="main" videos={videos} />
      </section>
    </div>
  );
};

export default Home;
