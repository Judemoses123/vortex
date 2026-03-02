import { FC, useEffect, useRef, useState, KeyboardEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileUploader } from "react-drag-drop-files";
import {
  Upload,
  X,
  Image as ImageIcon,
  Video,
  Loader2,
  Settings2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import axios from "axios";
import { toast } from "sonner";
import UploadDescriptionEditor from "./UploadDescriptionEditor";

const UploadPicker: FC = () => {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("PUBLIC");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Thumbnail State
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  // Status/Loading States
  const [videoId, setVideoId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingProgress, setProcessingProgress] = useState(0);

  /* ----------------------------- STABLE URL MANAGEMENT ----------------------------- */

  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setVideoUrl(null);
      return;
    }

    // Create the stable URL
    const newUrl = URL.createObjectURL(file);
    setVideoUrl(newUrl);

    // Only revoke when the file reference actually changes or unmounts
    return () => {
      URL.revokeObjectURL(newUrl);
    };
  }, [file]);

  useEffect(() => {
    // Separate cleanup for thumbnail to avoid interfering with video blob
    return () => {
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    };
  }, [thumbnailPreview]);

  /* ----------------------------- TAG LOGIC ----------------------------- */

  const addTag = () => {
    const trimmed = tagInput.trim().replace(/,/g, "");
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput("");
    }
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag();
    } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  };

  const removeTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  /* ----------------------------- UPLOAD LOGIC ----------------------------- */

  interface UploadPart {
    ETag: string;
    PartNumber: number;
  }

  const uploadVideo = async () => {
    if (!file || !title || isUploading) return;

    setIsUploading(true);
    setUploadProgress(0);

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

      const { uploadId, uploadUrls, key, videoId: tempVideoId } = init;

      // Upload thumbnail (non-blocking)
      if (thumbnailFile) {
        const fd = new FormData();
        fd.append("thumbnail", thumbnailFile);

        api
          .post(`/videos/${tempVideoId}/thumbnail`, fd)
          .catch((err) => {
            console.error("Thumbnail upload failed:", err);
            toast.error("Thumbnail upload failed. You can change it later.");
          });
      }

      const chunkSize = 10 * 1024 * 1024;
      const parts: UploadPart[] = [];

      for (let i = 0; i < uploadUrls.length; i++) {
        const start = i * chunkSize;
        const end = Math.min(file.size, start + chunkSize);
        const blob = file.slice(start, end);

        const res = await axios.put(uploadUrls[i], blob, {
          headers: { "Content-Type": file.type },
        });

        const etag = res.headers["etag"]?.replace(/"/g, "");

        if (!etag) {
          throw new Error(`Missing ETag for uploaded part ${i + 1}`);
        }

        parts.push({
          PartNumber: i + 1,
          ETag: etag,
        });

        setUploadProgress(Math.round(((i + 1) / uploadUrls.length) * 100));
      }

      const completeRes = await api.post("/upload/complete", {
        uploadId,
        key,
        parts,
      });

      setVideoId(completeRes.data.id);
      setUploaded(true);

      toast.success("Upload complete. Processing video...");
    } catch (err: any) {
      console.error("Upload failed:", err);

      if (axios.isAxiosError(err)) {
        toast.error(
          err.response?.data?.message ||
          "Upload failed due to a network or server error."
        );
      } else {
        toast.error("Upload failed. Please try again.");
      }
    } finally {
      setIsUploading(false);
    }
  };

  /* ----------------------------- THUMBNAIL LOGIC ----------------------------- */

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const f = new File([blob], "thumbnail.png", { type: "image/png" });
      handleThumbnailSelection(f);
    });
  };

  const handleFileSelect = (selected: File) => {
    if (selected.type !== "video/mp4") {
      toast.error("Only MP4 videos are supported");
      return;
    }

    setFile(selected);
  };

  const handleThumbnailSelection = (selectedFile: File) => {
    const img = new Image();
    const url = URL.createObjectURL(selectedFile);

    img.onload = () => {
      const targetRatio = 16 / 9;
      const imgRatio = img.width / img.height;

      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;

      if (imgRatio > targetRatio) {
        // image too wide → crop sides
        sw = img.height * targetRatio;
        sx = (img.width - sw) / 2;
      } else {
        // image too tall → crop top/bottom
        sh = img.width / targetRatio;
        sy = (img.height - sh) / 2;
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;

      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, sx, sy, sw, sh, 0, 0, 1280, 720);

      canvas.toBlob((blob) => {
        if (!blob) return;

        const croppedFile = new File([blob], "thumbnail.jpg", {
          type: "image/jpeg",
        });

        if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);

        setThumbnailFile(croppedFile);
        setThumbnailPreview(URL.createObjectURL(croppedFile));
      }, "image/jpeg", 0.92);

      URL.revokeObjectURL(url);
    };

    img.src = url;
  };

  /* ----------------------------- STATUS POLLING ----------------------------- */

  useEffect(() => {
    if (!videoId || processed) return;
    const interval = setInterval(async () => {
      try {
        const { data } = await api.get(`/videos/${videoId}/status`);
        if (data.uploadPercentage !== undefined) setProcessingProgress(data.uploadPercentage);
        if (data.status === "READY") {
          setProcessed(true);
          setProcessingProgress(100);
          clearInterval(interval);
          toast.success("Video processed successfully, redirecting...");
          setTimeout(() => navigate(`/watch/${videoId}`), 1500);
        }
      } catch (err) { console.error(err); }
    }, 3000);
    return () => clearInterval(interval);
  }, [videoId, processed, navigate]);

  /* ----------------------------- RENDERING ----------------------------- */

  if (!file) {
    return (
      <FileUploader handleChange={handleFileSelect} types={["MP4"]}>
        <div className="min-h-[80vh] flex items-center justify-center bg-[#0b0b0f] px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md w-full p-8 md:p-12 rounded-3xl border border-white/10 bg-[#14141b]/70 backdrop-blur-2xl text-center shadow-2xl">
            <div className="w-24 h-24 mx-auto mb-8 rounded-3xl bg-gradient-to-br from-[#ff8566] to-[#b870db] flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Upload className="w-12 h-12 text-gray-200" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Upload Video</h2>
            <p className="text-white/50 mb-8 leading-relaxed">Share your story with the world. <br /> Drag & drop your MP4 files here.</p>
            <button className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#ff8566] to-[#b870db] text-white font-bold hover:opacity-90 transition-all transform active:scale-95">Select File</button>
          </motion.div>
        </div>
      </FileUploader>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0f] pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8">
        <div className="flex items-center justify-between mb-6 md:mb-10 pb-4 md:pb-6 border-b border-white/5">
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-xl bg-white/5">
              <Settings2 className="w-5 h-5 md:w-6 md:h-6 text-[#ff8566]" />
            </div>
            <h1 className="text-lg md:text-2xl font-bold text-white">Video Details</h1>
          </div>
          <button onClick={() => !isUploading && setFile(null)} className="p-2 rounded-full hover:bg-white/10 text-white/40">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-col-reverse lg:grid lg:grid-cols-3 gap-6 md:gap-10">
          <div className="lg:col-span-2 space-y-8">
            <section className="space-y-6 bg-white/5 p-5 md:p-6 rounded-2xl border border-white/5">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white/40 mb-2 block">Title</label>
                <input
                  className="w-full px-4 py-3 md:py-4 rounded-xl bg-black/40 border border-white/10 text-white focus:border-[#ff8566] transition-all outline-none"
                  placeholder="What is your video about?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white/40 mb-2 block">Description</label>
                <UploadDescriptionEditor onContentChange={setDescription} />
              </div>
            </section>

            <section className="space-y-6 bg-white/5 p-5 md:p-6 rounded-2xl border border-white/5">
              <label className="text-xs font-bold uppercase tracking-wider text-white/40 block">Thumbnail</label>
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div className="flex flex-wrap gap-3">
                    <button onClick={captureFrame} className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-medium text-white transition-colors hover:bg-white/10">Capture Frame</button>
                    <button onClick={() => thumbnailInputRef.current?.click()} className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-medium text-white transition-colors hover:bg-white/10">Upload Image</button>
                  </div>
                  <input hidden ref={thumbnailInputRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleThumbnailSelection(e.target.files[0])} />
                  <p className="text-xs text-white/30 italic">Capture a frame from your video or upload a custom image (16:9 recommended).</p>
                </div>
                <div className="w-full md:w-64 aspect-video rounded-xl bg-black/40 border-2 border-white/10 overflow-hidden relative">
                  {thumbnailPreview ? <img src={thumbnailPreview} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-8 h-8 text-white/10" /></div>}
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="bg-white/5 p-6 rounded-2xl border border-white/5">
                <label className="text-xs font-bold uppercase tracking-wider text-white/40 mb-2 block">Visibility</label>
                <select className="w-full px-5 py-4 rounded-xl bg-black/40 border border-white/10 text-white outline-none appearance-none" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                  <option value="PUBLIC">Public</option>
                  <option value="UNLISTED">Unlisted</option>
                  <option value="PRIVATE">Private</option>
                </select>
              </section>
              <section className="bg-white/5 p-6 rounded-2xl border border-white/5">
                <label className="text-xs font-bold uppercase tracking-wider text-white/40 mb-2 block">Tags</label>
                <div className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 flex flex-wrap gap-2 min-h-[58px] focus-within:border-[#ff8566] transition-all">
                  <AnimatePresence>
                    {tags.map((tag, i) => (
                      <motion.span key={tag} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#ff8566]/20 text-[#ff8566] text-sm font-medium border border-[#ff8566]/20">
                        {tag}
                        <X size={14} className="cursor-pointer hover:text-white" onClick={() => removeTag(i)} />
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  <input
                    className="flex-1 bg-transparent border-none outline-none text-white text-sm min-w-[120px] py-1"
                    placeholder={tags.length === 0 ? "Tutorial, Vlog..." : ""}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                  />
                </div>
              </section>
            </div>
          </div>

          <div className="space-y-6">
            <div className="sticky top-4 space-y-4 z-10">
              <div className="rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10">
                <video ref={videoRef} controls src={videoUrl || ""} className="w-full aspect-video" />
                <div className="p-3 md:p-4 bg-white/5 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-[#ff8566]/20 text-[#ff8566]"><Video className="w-4 h-4" /></div>
                  <p className="text-xs text-white/60 truncate font-medium flex-1">{file.name}</p>
                </div>
              </div>

              {(isUploading || uploaded) && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-5 rounded-2xl bg-white/5 border border-[#ff8566]/20 space-y-3">
                  <div className="flex justify-between text-xs font-bold uppercase text-white/60">
                    <span>{processed ? "Ready" : uploaded ? "Server Processing" : "Uploading File"}</span>
                    <span className="text-[#ff8566]">{uploaded ? processingProgress : uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div className="h-full bg-[#ff8566]" animate={{ width: `${uploaded ? processingProgress : uploadProgress}%` }} />
                  </div>
                </motion.div>
              )}

              <div className="flex flex-col gap-3">
                {!uploaded && (
                  <button onClick={uploadVideo} disabled={isUploading || !title} className="w-full py-4 rounded-xl bg-gradient-to-r from-[#ff8566] to-[#b870db] text-white font-bold disabled:opacity-30 shadow-xl shadow-orange-500/10 flex items-center justify-center gap-3 active:scale-[0.98] transition-transform">
                    {isUploading ? <><Loader2 className="w-5 h-5 animate-spin" /> {uploadProgress}%</> : <><Upload className="w-5 h-5" /> Publish</>}
                  </button>
                )}
                {processed && (
                  <button onClick={() => navigate(`/watch/${videoId}`)} className="w-full py-4 rounded-xl bg-green-500 text-black font-bold active:scale-[0.98] transition-transform">Go to Video</button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadPicker;