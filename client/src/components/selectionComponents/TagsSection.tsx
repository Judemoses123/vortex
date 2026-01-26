import { FC, useEffect, useRef, useState } from "react";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import api from "../../utils/api";

interface TagProp {
  name: string;
  usageCount?: number;
}

interface TagsSectionProps {
  selected: string;
  onSelect: (tag: string) => void;
}

const TagsSection: FC<TagsSectionProps> = ({ selected, onSelect: setSelected }) => {

  const scrollRef = useRef<HTMLDivElement>(null);

  const [tags, setTags] = useState<TagProp[]>([{
    name: "All"
  }
  ]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;

    const { clientWidth } = scrollRef.current;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -clientWidth * 0.7 : clientWidth * 0.7,
      behavior: "smooth",
    });
  };

  const fetchTags = async () => {
    try {
      const response = await api.get("/videos/tags");
      setTags([{
        name: "All"
      }, ...response.data]);
    }
    catch (err) {
      console.log("Error fetching tags:", err);
    }
  }

  useEffect(() => {
    fetchTags();
  }, []);

  return (
    <div className="relative w-full">
      {/* LEFT CHEVRON */}
      <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-r from-[#0b0b0f] to-transparent px-1">
        <button
          onClick={() => scroll("left")}
          className="h-9 w-9 rounded-full flex items-center justify-center
                     text-zinc-400 hover:text-white
                     bg-[#1c1c2480] hover:bg-[#2a2a3480]
                     backdrop-blur transition"
        >
          <ChevronLeftIcon fontSize="small" />
        </button>
      </div>

      {/* TAGS */}
      <div
        ref={scrollRef}
        className="
          flex items-center gap-2
          px-12 py-2
          overflow-x-auto whitespace-nowrap
          scroll-smooth
        "
        style={{
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
        }}
      >
        {tags.map(tag => {
          const isActive = selected === tag.name;

          return (
            <button
              key={tag.name}
              onClick={() => setSelected(tag.name)}
              className={`
                px-4 py-2 rounded-xl text-sm font-medium
                transition-colors duration-150 capitalize
                ${isActive
                  ? "bg-gradient-to-br from-[#ff8566] to-[#b870db] text-zinc-900 shadow"
                  : "bg-[#22222a80] text-zinc-400 hover:text-zinc-200 hover:bg-[#2a2a3480]"
                }
              `}
            >
              {tag?.name}
            </button>
          );
        })}
      </div>

      {/* RIGHT CHEVRON */}
      <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-l from-[#0b0b0f] to-transparent px-1">
        <button
          onClick={() => scroll("right")}
          className="h-9 w-9 rounded-full flex items-center justify-center
                     text-zinc-400 hover:text-white
                     bg-[#1c1c2480] hover:bg-[#2a2a3480]
                     backdrop-blur transition"
        >
          <ChevronRightIcon fontSize="small" />
        </button>
      </div>
    </div>
  );
};

export default TagsSection;
