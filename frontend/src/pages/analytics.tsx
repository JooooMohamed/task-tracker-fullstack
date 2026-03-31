import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/router";
import api from "@/utils/api";
import toast from "react-hot-toast";
import { useDarkMode } from "@/context/DarkModeContext";
import {
  ArrowLeft,
  Moon,
  Sun,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  BarChart3,
  PieChart as PieIcon,
  Tag,
} from "lucide-react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";

interface AnalyticsData {
  totalTasks: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  productivityTrend: { date: string; completed: number; created: number }[];
  overdueCount: number;
  tagDistribution: { tag: string; count: number }[];
  avgCompletionHours: number;
  weeklyTrend: { week: string; year: number; completed: number }[];
  completionRate: number;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#9ca3af",
  "in-progress": "#f59e0b",
  completed: "#10b981",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "#3b82f6",
  medium: "#f97316",
  high: "#ef4444",
};

const TAG_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f59e0b",
  "#ef4444",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#06b6d4",
];

export default function Analytics() {
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const initialize = useAuthStore((s) => s.initialize);
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useDarkMode();

  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    const fetchAnalytics = async () => {
      try {
        const res = await api.get("/api/analytics/dashboard");
        setData(res.data);
      } catch {
        toast.error("Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [user]);

  if (isLoading || loading || !data) {
    return (
      <div className="min-h-screen gradient-mesh bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  const statusPieData = Object.entries(data.byStatus).map(([name, value]) => ({
    name:
      name === "in-progress"
        ? "In Progress"
        : name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  const priorityPieData = Object.entries(data.byPriority).map(
    ([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }),
  );

  // Format dates for chart
  const trendData = data.productivityTrend.map((d) => ({
    ...d,
    date: new Date(d.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
      {/* Nav */}
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
            >
              <ArrowLeft size={18} />
            </Link>
            <h1 className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <BarChart3 size={18} className="text-indigo-500" />
              Analytics
            </h1>
          </div>
          <button
            onClick={toggleDarkMode}
            className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-slide-up">
        {/* ── KPI Cards ──────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            icon={<CheckCircle2 size={22} className="text-emerald-500" />}
            label="Completion Rate"
            value={`${data.completionRate}%`}
            sub={`${data.byStatus.completed || 0} of ${data.totalTasks} tasks`}
            color="emerald"
          />
          <StatCard
            icon={<TrendingUp size={22} className="text-blue-500" />}
            label="Total Tasks"
            value={String(data.totalTasks)}
            sub={`${data.byStatus.pending || 0} pending`}
            color="blue"
          />
          <StatCard
            icon={<AlertTriangle size={22} className="text-red-500" />}
            label="Overdue"
            value={String(data.overdueCount)}
            sub="need attention"
            color="red"
          />
          <StatCard
            icon={<Clock size={22} className="text-amber-500" />}
            label="Avg Completion"
            value={`${data.avgCompletionHours}h`}
            sub="hours per task"
            color="amber"
          />
        </div>

        {/* ── Productivity Trend (Area) ──────────────────── */}
        <div className="glass-card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <TrendingUp size={18} /> Productivity Trend (30 days)
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={darkMode ? "#374151" : "#e5e7eb"}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: darkMode ? "#9ca3af" : "#6b7280" }}
                interval="preserveStartEnd"
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: darkMode ? "#9ca3af" : "#6b7280" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? "#1f2937" : "#fff",
                  border: `1px solid ${darkMode ? "#374151" : "#e5e7eb"}`,
                  borderRadius: 8,
                  color: darkMode ? "#f3f4f6" : "#111827",
                }}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="completed"
                stroke="#10b981"
                fillOpacity={1}
                fill="url(#colorCompleted)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="created"
                stroke="#3b82f6"
                fillOpacity={1}
                fill="url(#colorCreated)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* ── Pie Charts Row ─────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Status Distribution */}
          <div className="glass-card p-5">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <PieIcon size={18} /> Status Distribution
            </h2>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={statusPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                  labelLine={false}
                >
                  {statusPieData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        STATUS_COLORS[
                          entry.name.toLowerCase().replace(" ", "-")
                        ] || "#6b7280"
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Priority Distribution */}
          <div className="glass-card p-5">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <PieIcon size={18} /> Priority Distribution
            </h2>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={priorityPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                  labelLine={false}
                >
                  {priorityPieData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        PRIORITY_COLORS[entry.name.toLowerCase()] || "#6b7280"
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Tags Bar Chart ─────────────────────────────── */}
        {data.tagDistribution.length > 0 && (
          <div className="glass-card p-5">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Tag size={18} /> Top Tags
            </h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.tagDistribution}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? "#374151" : "#e5e7eb"}
                />
                <XAxis
                  dataKey="tag"
                  tick={{
                    fontSize: 11,
                    fill: darkMode ? "#9ca3af" : "#6b7280",
                  }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fontSize: 11,
                    fill: darkMode ? "#9ca3af" : "#6b7280",
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? "#1f2937" : "#fff",
                    border: `1px solid ${darkMode ? "#374151" : "#e5e7eb"}`,
                    borderRadius: 8,
                    color: darkMode ? "#f3f4f6" : "#111827",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {data.tagDistribution.map((_, i) => (
                    <Cell key={i} fill={TAG_COLORS[i % TAG_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* ── Weekly Completions ─────────────────────────── */}
        {data.weeklyTrend.length > 0 && (
          <div className="glass-card p-5">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <BarChart3 size={18} /> Weekly Completions (12 weeks)
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.weeklyTrend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? "#374151" : "#e5e7eb"}
                />
                <XAxis
                  dataKey="week"
                  tick={{
                    fontSize: 11,
                    fill: darkMode ? "#9ca3af" : "#6b7280",
                  }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{
                    fontSize: 11,
                    fill: darkMode ? "#9ca3af" : "#6b7280",
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? "#1f2937" : "#fff",
                    border: `1px solid ${darkMode ? "#374151" : "#e5e7eb"}`,
                    borderRadius: 8,
                    color: darkMode ? "#f3f4f6" : "#111827",
                  }}
                />
                <Bar dataKey="completed" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <div className="glass-card p-4 flex items-center gap-3">
      <div
        className={`p-2 bg-${color}-100 dark:bg-${color}-900/30 rounded-xl flex-shrink-0`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
          {label}
        </p>
        <p className="text-xl font-extrabold text-gray-900 dark:text-white">
          {value}
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
          {sub}
        </p>
      </div>
    </div>
  );
}
