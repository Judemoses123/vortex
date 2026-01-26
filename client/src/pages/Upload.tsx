import { FC } from "react";
import Navbar from "../components/navigation/Navbar";
import UploadPicker from "../components/upload/UploadPicker";


const Upload: FC = () => {
  return (
    <main className="w-full h-full p-10 max-[640px]:p-2">
      <UploadPicker />
    </main>
  );
};
export default Upload;
