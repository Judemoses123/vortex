import { FC, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Play, Mail, Lock, User, ArrowRight, Sparkles } from "lucide-react";
import { useDispatch } from "react-redux";
import { AppDispatch } from "../store/store";
import loginAsync from "../store/AsyncThunk/loginAsync";
import signupAsync from "../store/AsyncThunk/signupAsync";

const Accounts: FC = () => {
    const [mode, setMode] = useState<"login" | "signup">("login");
    const [name, setName] = useState("");
    const [emailId, setEmailId] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const redirect = new URLSearchParams(window.location.search).get("redirect") || "/";

    const navigate = useNavigate()


    const dispatch = useDispatch<AppDispatch>();

    const submitForm = async () => {
        setIsLoading(true)
        if (mode == "login") {
            const loginData = {
                emailId: emailId,
                password: password
            }
            console.log(loginData);
            const loginResponse = await dispatch(loginAsync(loginData));
            if (loginResponse.payload) {
                navigate(redirect);  // ← Redirect after successful login
            }
        }
        else if (mode == "signup") {
            const signupData = {
                name: name,
                emailId: emailId,
                password: password
            }
            console.log(signupData)
            const signupResponse = await dispatch(signupAsync(signupData));
            if (signupResponse.payload) {
                navigate(redirect);  // ← Redirect after successful signup
            }
            console.log(signupResponse);
        }
        setIsLoading(false);
    }

    return (
        <div className="relative min-h-screen w-full bg-[#0b0b0f] overflow-hidden flex items-center justify-center">
            {/* Ambient glow */}
            <motion.div
                className="absolute -top-1/2 -left-1/2 w-[80vw] h-[80vw] 
                   bg-gradient-to-br from-pink-500/20 via-transparent to-transparent 
                   rounded-full blur-[140px]"
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
                className="absolute -bottom-1/2 -right-1/2 w-[80vw] h-[80vw] 
                   bg-gradient-to-tl from-violet-500/20 via-transparent to-transparent 
                   rounded-full blur-[160px]"
                animate={{ scale: [1.15, 1, 1.15] }}
                transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
            />

            {/* Grid texture */}
            <div
                className="absolute inset-0 opacity-[0.025]"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
                    backgroundSize: "48px 48px",
                }}
            />

            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative z-10 w-full max-w-md px-4"
            >
                {/* Logo */}
                <Link to="/" className="flex items-center justify-center gap-3 mb-8">
                    <div className="relative">
                        {/* <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#ff8566] via-[#ff8566] to-[#b870db] flex items-center justify-center">
                            <Play className="w-6 h-6 text-white fill-white" />
                        </div> */}
                        <div className="bg-gradient-to-br from-[#ff8566]  to-[#b870db] rounded-xl h-12 w-12 flex items-center justify-center hover:rotate-180 transition-transform duration-300">
                            <span className="font-bold text-lg">V</span>
                        </div>
                        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#ff8566] via-[#ff8566] to-[#b870db] blur-lg opacity-40" />
                    </div>
                    <span className="text-3xl font-bold text-white/90 tracking-tight">
                        Vortex
                    </span>
                </Link>

                {/* Card */}
                <motion.div
                    layout
                    className="
            backdrop-blur-2xl
            bg-[#14141b]/70
            border border-white/10
            rounded-2xl
            p-8
            shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_40px_120px_rgba(0,0,0,0.8)]
          "
                >
                    {/* Header */}
                    <div className="text-center mb-8">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={mode}
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 8 }}
                                transition={{ duration: 0.2 }}
                            >
                                <h1 className="text-2xl font-semibold text-white/90 mb-2">
                                    {mode === "login" ? "Welcome back" : "Create account"}
                                </h1>
                                <p className="text-sm text-white/60">
                                    {mode === "login"
                                        ? "Pick up right where you left off"
                                        : "Join Vortex and start watching"}
                                </p>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Form */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            submitForm();
                        }}
                        className="space-y-4"
                    >
                        <AnimatePresence>
                            {mode === "signup" && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                >
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                                        <input
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Full name"
                                            className="w-full pl-12 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white/90 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500/50 transition"
                                        />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                            <input
                                type="email"
                                value={emailId}
                                onChange={(e) => setEmailId(e.target.value)}
                                placeholder="Email address"
                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white/90 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500/50 transition"
                            />
                        </div>

                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 text-white/90 placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500/50 transition"
                            />
                        </div>

                        {/* {mode === "login" && (
                            <div className="text-right">
                                <button className="text-sm text-white/50 hover:text-white transition">
                                    Forgot password?
                                </button>
                            </div>
                        )} */}

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={isLoading}
                            className="
                w-full py-3 rounded-xl
                bg-gradient-to-r from-pink-500 to-violet-500
                text-white font-semibold
                flex items-center justify-center gap-2
                shadow-lg shadow-pink-500/20
                disabled:opacity-50
              "
                        >
                            {isLoading ? (
                                <motion.div
                                    className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                />
                            ) : (
                                <>
                                    {mode === "login" ? "Sign in" : "Create account"}
                                    <ArrowRight className="w-5 h-5" />
                                </>
                            )}
                        </motion.button>
                    </form>

                    {/* Divider */}
                    <div className="flex items-center gap-4 my-6">
                        <div className="flex-1 h-px bg-white/10" />
                        <span className="text-xs text-white/40">or</span>
                        <div className="flex-1 h-px bg-white/10" />
                    </div>

                    {/* Social */}
                    {/* <div className="grid grid-cols-2 gap-3">
                        {["Google", "GitHub"].map((p) => (
                            <button
                                key={p}
                                className="py-3 rounded-xl bg-black/40 border border-white/10 text-white/80 hover:bg-white/5 transition"
                            >
                                {p}
                            </button>
                        ))}
                    </div> */}

                    {/* Toggle */}
                    <div className="mt-6 text-center">
                        <button
                            onClick={() => setMode(mode === "login" ? "signup" : "login")}
                            className="text-sm text-white/50 hover:text-white transition"
                        >
                            {mode === "login"
                                ? "Don’t have an account? Sign up"
                                : "Already have an account? Sign in"}
                        </button>
                    </div>
                </motion.div>

                <p className="mt-6 text-xs text-white/40 flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Premium streaming experience
                </p>
            </motion.div>
        </div>
    );
};

export default Accounts;
