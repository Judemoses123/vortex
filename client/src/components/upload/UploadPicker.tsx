import { FC, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileUploader } from "react-drag-drop-files";
import {
  Upload,
  X,
  Image,
  Video,
  CheckCircle,
} from "lucide-react";
import UploadDescriptionEditor from "./UploadDescriptionEditor";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import axios from "axios";

const UploadPicker: FC = () => {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [tags, setTags] = useState<string[]>([]);

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  const [videoId, setVideoId] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [processed, setProcessed] = useState(false);

  /* ----------------------------- UPLOAD ----------------------------- */

  interface UploadPart {
    ETag: string;
    PartNumber: number;
  }

  const uploadVideo = async () => {
    if (!file || !title) return;

    try {
      const { data: init } = await api.post("/upload/initiate", {
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        title,
        description,
        visibility,
        tags,
      });

      const { uploadId, uploadUrls, key } = init;
      const chunkSize = 10 * 1024 * 1024;
      const parts: UploadPart[] = [];

      for (let i = 0; i < uploadUrls.length; i++) {
        const start = i * chunkSize;
        const end = Math.min(file.size, start + chunkSize);
        const blob = file.slice(start, end);

        const res = await axios.put(uploadUrls[i], blob, {
          headers: { "Content-Type": file.type },
        });

        parts.push({
          PartNumber: i + 1,
          ETag: res.headers["etag"]?.replace(/"/g, ""),
        });
      }

      const completeRes = await api.post("/upload/complete", {
        uploadId,
        key,
        parts,
      });

      setVideoId(completeRes.data.id);
      setUploaded(true);

      if (thumbnailFile) {
        const fd = new FormData();
        fd.append("thumbnail", thumbnailFile);

        await api.post(
          `/videos/${completeRes.data.id}/thumbnail`,
          fd
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  /* ----------------------------- THUMBNAIL ----------------------------- */

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const f = new File([blob], "thumbnail.png", {
        type: "image/png",
      });
      setThumbnailFile(f);
      setThumbnailPreview(URL.createObjectURL(f));
    });
  };

  /* ----------------------------- STATUS ----------------------------- */

  useEffect(() => {
    if (!videoId || processed) return;

    const interval = setInterval(async () => {
      const { data } = await api.get(`/videos/${videoId}/status`);
      if (data.status === "READY") {
        setProcessed(true);
        navigate(`/watch/${videoId}`);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [videoId, processed]);

  /* ----------------------------- FILE PICKER ----------------------------- */

  if (!file) {
    return (
      <FileUploader handleChange={setFile} types={["MP4"]}>
        <div className="min-h-[70vh] flex items-center justify-center bg-[#0b0b0f]">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="
              max-w-md w-full
              p-10 rounded-2xl
              border border-white/10
              bg-[#14141b]/70 backdrop-blur-xl
              text-center
              shadow-[0_40px_120px_rgba(0,0,0,0.8)]
            "
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-[#ff8566] via-[#ff8566] to-[#b870db] flex items-center justify-center">
              <Upload className="w-10 h-10 text-white" />
            </div>

            <h2 className="text-xl font-semibold text-white/90 mb-2">
              Upload a video
            </h2>
            <p className="text-sm text-white/50 mb-6">
              Drag & drop or click to select an MP4 file
            </p>

            <button
              className="
                px-6 py-3 rounded-xl
                bg-gradient-to-r from-[#ff8566] via-[#ff8566] to-[#b870db]
                text-white font-medium
                shadow-lg shadow-pink-500/20
              "
            >
              Select file
            </button>
          </motion.div>
        </div>
      </FileUploader>
    );
  }

  /* ----------------------------- EDITOR ----------------------------- */

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 text-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold">Upload details</h1>
        <button
          onClick={() => setFile(null)}
          className="p-2 rounded-lg hover:bg-white/5"
        >
          <X className="w-5 h-5 text-white/60" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-8 max-lg:grid-cols-1">
        {/* LEFT */}
        <div className="col-span-2 space-y-6">
          <div>
            <label className="text-sm text-white/60">Title</label>
            <input
              className="
                mt-1 w-full px-4 py-3 rounded-xl
                bg-black/40 border border-white/10
                text-white/90
                focus:outline-none focus:ring-2 focus:ring-pink-500/20
              "
              placeholder="Give your video a title"
              value={title}
              maxLength={100}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm text-white/60">Description</label>
            <div className="mt-2">
              <UploadDescriptionEditor onContentChange={setDescription} />
            </div>
          </div>
          <div>
            <label className="text-sm text-white/60">Tags (comma separated)</label>
            <input
              className="
                mt-1 w-full px-4 py-3 rounded-xl
                bg-black/40 border border-white/10
                text-white/90
                focus:outline-none focus:ring-2 focus:ring-pink-500/20
              "
              placeholder="e.g. music, tutorial, vlog"
              value={tags.join(", ")}
              onChange={(e) =>
                setTags(
                  e.target.value
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter((tag) => tag.length > 0)
                )
              }
            />
          </div>

          <div>
            <label className="text-sm text-white/60">Thumbnail</label>
            <div className="flex gap-3 mt-2">
              <button
                onClick={captureFrame}
                className="px-4 py-2 rounded-lg border border-white/10 hover:bg-white/5"
              >
                Capture frame
              </button>
              <button
                onClick={() => thumbnailInputRef.current?.click()}
                className="px-4 py-2 rounded-lg border border-white/10 hover:bg-white/5"
              >
                Upload image
              </button>
              <input
                hidden
                ref={thumbnailInputRef}
                type="file"
                accept="image/*"
                onChange={(e) =>
                  e.target.files &&
                  setThumbnailFile(e.target.files[0])
                }
              />
            </div>

            {thumbnailPreview && (
              <img
                src={thumbnailPreview}
                className="mt-4 w-72 aspect-video rounded-xl object-cover border border-white/10"
              />
            )}
          </div>

          <div>
            <label className="text-sm text-white/60">Visibility</label>
            <select
              className="
                mt-1 px-4 py-3 rounded-xl
                bg-black/40 border border-white/10
                text-white
              "
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
            >
              <option value="PUBLIC">Public</option>
              <option value="UNLISTED">Unlisted</option>
              <option value="PRIVATE">Private</option>
            </select>
          </div>
        </div>

        {/* RIGHT */}
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden bg-black border border-white/10">
            <video
              ref={videoRef}
              controls
              src={URL.createObjectURL(file)}
              className="w-full aspect-video"
            />
          </div>
          <p className="text-sm text-white/50 truncate flex items-center gap-2">
            <Video className="w-4 h-4" />
            {file.name}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-10 flex items-center justify-end gap-4">
        {!uploaded && (
          <button
            onClick={uploadVideo}
            className="
              px-8 py-3 rounded-xl
              bg-gradient-to-r from-pink-500 to-violet-500
              text-white font-medium
              shadow-lg shadow-pink-500/20
            "
          >
            Upload
          </button>
        )}

        {uploaded && !processed && (
          <span className="text-sm text-white/50 flex items-center gap-2">
            <Image className="w-4 h-4" />
            Processing video…
          </span>
        )}

        {processed && (
          <span className="text-sm text-green-400 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Ready
          </span>
        )}
      </div>
    </div>
  );
};

export default UploadPicker;
