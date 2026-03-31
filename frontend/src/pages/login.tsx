import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import Link from "next/link";
import toast from "react-hot-toast";
import { Moon, Sun, Mail, Lock, ArrowRight, CheckCircle } from "lucide-react";
import { useDarkMode } from "@/context/DarkModeContext";
import { loginSchema } from "@/utils/validation";
import { ZodError } from "zod";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const { darkMode, toggleDarkMode } = useDarkMode();
  const login = useAuthStore((state) => state.login);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    try {
      loginSchema.parse({ email, password });
    } catch (err) {
      if (err instanceof ZodError) {
        const errors: Record<string, string> = {};
        err.issues.forEach((issue) => {
          const field = issue.path[0] as string;
          if (!errors[field]) errors[field] = issue.message;
        });
        setFieldErrors(errors);
        setError(err.issues[0]?.message || "Validation failed");
        return;
      }
    }

    setIsLoading(true);

    try {
      await login(email, password);
      toast.success("Welcome back!");
      router.push("/");
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-mesh bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4 transition-colors">
      <button
        onClick={toggleDarkMode}
        className="fixed top-4 right-4 p-2.5 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg text-gray-600 dark:text-gray-300 rounded-xl shadow-lg hover:shadow-xl transition-all z-50 border border-gray-200/50 dark:border-gray-700/50"
        aria-label="Toggle dark mode"
        aria-pressed={darkMode}
      >
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="w-full max-w-md animate-slide-up">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-500/25 mb-4 animate-float">
            <span className="text-2xl">📋</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Welcome back
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1.5">
            Sign in to continue to your workspace
          </p>
        </div>

        {/* Card */}
        <div className="glass-card p-8">
          {error && (
            <div
              className="bg-red-50 dark:bg-red-900/20 border border-red-200/50 dark:border-red-800/50 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl mb-5 text-sm animate-scale-in"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((p) => ({ ...p, email: "" }));
                  }}
                  required
                  className={`input-field pl-10 ${fieldErrors.email ? "!border-red-400 !ring-red-500/20" : ""}`}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
              {fieldErrors.email && (
                <p className="text-red-500 text-xs mt-1.5">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((p) => ({ ...p, password: "" }));
                  }}
                  required
                  className={`input-field pl-10 ${fieldErrors.password ? "!border-red-400 !ring-red-500/20" : ""}`}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
              {fieldErrors.password && (
                <p className="text-red-500 text-xs mt-1.5">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold transition-colors"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>

        {/* Feature hints */}
        <div className="mt-6 flex flex-col gap-2 text-xs text-gray-400 dark:text-gray-500">
          {[
            "Kanban boards & task management",
            "AI-powered daily planner",
            "Team collaboration",
          ].map((f) => (
            <div key={f} className="flex items-center gap-2">
              <CheckCircle size={12} className="text-emerald-500" />
              {f}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
