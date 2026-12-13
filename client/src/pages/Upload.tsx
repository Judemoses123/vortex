import { FC } from "react";
import Navbar from "../components/navigation/Navbar";
import UploadPicker from "../components/upload/UploadPicker";
import { useSelector } from "react-redux";
import { NavLink } from "react-router-dom";


const Upload: FC = () => {
  const isLoggedIn = useSelector((state: any) => state.auth.isLoggedIn);
  return (
    <main className="w-full h-full p-10 max-[640px]:p-2">
      {isLoggedIn ?
        <UploadPicker />
        : <div className="px-4 py-4 flex flex-col items-center justify-center gap-3 max-w-lg mx-auto mt-20 bg-zinc-900/70 border border-zinc-800 rounded-lg">
          <div className="text-sm text-zinc-400 leading-snug">
            Sign in to upload videos, and personalize your feed.
          </div>

          <NavLink
            to="/accounts"
            className="w-full text-center py-2 rounded-lg font-medium
                       bg-gradient-to-br from-[#ff8566] to-[#b870db]
                       text-black hover:opacity-90 transition"
          >
            Sign in
          </NavLink>

          <NavLink
            to="/"
            className="w-full text-center py-2 rounded-lg text-sm
                       text-zinc-300 hover:bg-zinc-800 transition"
          >
            Explore without signing in
          </NavLink>
        </div>}
    </main>
  );
};
export default Upload;
