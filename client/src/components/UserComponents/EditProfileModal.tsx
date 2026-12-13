import { FC, useRef, useState } from "react";
import { X, Camera } from "lucide-react";
import api from "../../utils/api";
import { useDispatch, useSelector } from "react-redux";
import { login } from "../../store/Reducers/AuthReducer";
import { toast } from "sonner";

interface EditProfileModalProps {
    onClose: () => void;
    onUpdated?: () => void;
}

const EditProfileModal: FC<EditProfileModalProps> = ({
    onClose,
    onUpdated
}) => {
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const user = useSelector((state: any) => state.auth);

    const [name, setName] = useState(user?.name || "");
    const [avatarPreview, setAvatarPreview] = useState<string>(user?.channelPictureUrl || "");
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);

    const [showPassword, setShowPassword] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [changingPassword, setChangingPassword] = useState(false);

    const dispatch = useDispatch();

    const handleAvatarSelect = (file: File) => {
        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const formData = new FormData();
            formData.append("name", name);

            if (avatarFile) {
                formData.append("channelPicture", avatarFile);
            }

            const res = await api.put("/auth/me", formData);
            toast.success("Profile updated successfully!");
            if (res.status === 200) {
                const response = await api.get("/auth/me");
                dispatch(login(response.data));
            }
            onUpdated?.();
            onClose();
        } catch (err) {
            console.error("Failed to update profile", err);
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();

        if (newPassword.length < 8) {
            toast.error("New password must be at least 8 characters");
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("Passwords don't match");
            return;
        }

        setChangingPassword(true);
        try {
            await api.put("/auth/password", { currentPassword, newPassword });
            toast.success("Password changed");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setShowPassword(false);
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Could not change password");
        } finally {
            setChangingPassword(false);
        }
    };

    const passwordInput = "bg-zinc-800/70 border border-zinc-700 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:border-[#ff8566]";

    return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center">
            <div className="w-11/12 md:w-[420px] rounded-2xl bg-[#121218] border border-zinc-800 p-6 relative">

                {/* Close */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-200"
                >
                    <X size={18} />
                </button>

                <h2 className="text-xl font-semibold text-zinc-200 mb-6">
                    Edit profile
                </h2>

                <form onSubmit={handleSubmit} className="flex flex-col gap-6">

                    {/* Avatar */}
                    <div className="flex flex-col items-center gap-3">
                        <div
                            className="relative w-24 h-24 rounded-full overflow-hidden group cursor-pointer"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <img
                                src={avatarPreview || "/image/placeholder.png"}
                                alt="avatar"
                                className="w-full h-full object-cover"
                            />

                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                                <Camera size={20} className="text-white" />
                            </div>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                                if (e.target.files?.[0]) {
                                    handleAvatarSelect(e.target.files[0]);
                                }
                            }}
                        />

                        <span className="text-xs text-zinc-500">
                            Click to change channel picture
                        </span>
                    </div>

                    {/* Name */}
                    <div className="flex flex-col gap-1">
                        <label className="text-sm text-zinc-400">
                            Channel name
                        </label>
                        <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="
                bg-zinc-800/70 border border-zinc-700
                rounded-xl px-4 py-2
                text-zinc-200
                focus:outline-none focus:border-[#ff8566]
              "
                            placeholder="Your channel name"
                            maxLength={50}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="
                px-5 py-2 rounded-xl
                bg-gradient-to-br from-[#ff8566] to-[#b870db]
                text-black font-semibold
                disabled:opacity-60
              "
                        >
                            {saving ? "Saving…" : "Save"}
                        </button>
                    </div>
                </form>

                {/* Password */}
                <div className="mt-6 pt-4 border-t border-zinc-800">
                    {!showPassword ? (
                        <button
                            type="button"
                            onClick={() => setShowPassword(true)}
                            className="text-sm text-zinc-400 hover:text-zinc-200"
                        >
                            Change password
                        </button>
                    ) : (
                        <form onSubmit={handlePasswordChange} className="flex flex-col gap-3">
                            <input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                className={passwordInput}
                                placeholder="Current password"
                                autoComplete="current-password"
                                required
                            />
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className={passwordInput}
                                placeholder="New password (8+ characters)"
                                autoComplete="new-password"
                                required
                            />
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className={passwordInput}
                                placeholder="Confirm new password"
                                autoComplete="new-password"
                                required
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(false)}
                                    className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={changingPassword}
                                    className="px-5 py-2 rounded-xl bg-zinc-200 text-black font-semibold disabled:opacity-60"
                                >
                                    {changingPassword ? "Changing…" : "Change password"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EditProfileModal;
