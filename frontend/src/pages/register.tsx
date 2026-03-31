import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import Link from "next/link";
import toast from "react-hot-toast";
import { Moon, Sun, User, Mail, Lock, ArrowRight } from "lucide-react";
import { useDarkMode } from "@/context/DarkModeContext";
import { registerSchema } from "@/utils/validation";
import { ZodError } from "zod";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const { darkMode, toggleDarkMode } = useDarkMode();
  const register = useAuthStore((state) => state.register);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    try {
      registerSchema.parse({ name, email, password, confirmPassword });
    } catch (err) {
      if (err instanceof ZodError) {
        const errors: Record<string, string> = {};
        err.issues.forEach((issue) => {
          const field = issue.path[0] as string;
          if (!errors[field]) errors[field] = issue.message;
        });
        setFieldErrors(errors);
        const firstMsg = err.issues[0]?.message || "Validation failed";
        setError(firstMsg);
        return;
      }
    }

    setIsLoading(true);

    try {
      await register(name, email, password);
      toast.success("Account created successfully!");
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
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-500/25 mb-4 animate-float">
            <span className="text-2xl">🚀</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Create Account
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1.5">
            Start managing your tasks today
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Name
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((p) => ({ ...p, name: "" }));
                  }}
                  required
                  className={`input-field pl-10 ${fieldErrors.name ? "!border-red-400 !ring-red-500/20" : ""}`}
                  placeholder="John Doe"
                  autoComplete="name"
                />
              </div>
              {fieldErrors.name && (
                <p className="text-red-500 text-xs mt-1.5">
                  {fieldErrors.name}
                </p>
              )}
            </div>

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
                  autoComplete="new-password"
                />
              </div>
              {fieldErrors.password && (
                <p className="text-red-500 text-xs mt-1.5">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setFieldErrors((p) => ({ ...p, confirmPassword: "" }));
                  }}
                  required
                  className={`input-field pl-10 ${fieldErrors.confirmPassword ? "!border-red-400 !ring-red-500/20" : ""}`}
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
              </div>
              {fieldErrors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1.5">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Sign Up
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
