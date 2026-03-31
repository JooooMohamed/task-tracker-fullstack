import { useState, useEffect, useRef } from "react";
import api from "@/utils/api";
import { INotification } from "@/types/task";
import { useRouter } from "next/router";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  AlertTriangle,
  MessageSquare,
  UserPlus,
  Link2,
  X,
  Trash2,
} from "lucide-react";

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const fetchNotifications = async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        api.get("/api/notifications?limit=20"),
        api.get("/api/notifications/unread-count"),
      ]);
      setNotifications(notifRes.data);
      setUnreadCount(countRes.data.count);
    } catch {}
  };

  // Also trigger deadline check periodically
  const checkDeadlines = async () => {
    try {
      await api.post("/api/notifications/check-deadlines");
      fetchNotifications();
    } catch {}
  };

  useEffect(() => {
    fetchNotifications();
    checkDeadlines();
    const interval = setInterval(
      () => {
        fetchNotifications();
        checkDeadlines();
      },
      5 * 60 * 1000,
    ); // every 5 minutes
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const markRead = async (id: string) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api.put("/api/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const deleteNotif = async (id: string) => {
    try {
      await api.delete(`/api/notifications/${id}`);
      const n = notifications.find((x) => x._id === id);
      setNotifications((prev) => prev.filter((x) => x._id !== id));
      if (n && !n.read) setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const typeIcons: Record<string, React.ReactNode> = {
    due_soon: <Clock size={14} className="text-amber-500" />,
    overdue: <AlertTriangle size={14} className="text-red-500" />,
    task_completed: <Check size={14} className="text-emerald-500" />,
    comment: <MessageSquare size={14} className="text-cyan-500" />,
    assigned: <UserPlus size={14} className="text-indigo-500" />,
    dependency_resolved: <Link2 size={14} className="text-orange-500" />,
    board_invite: <UserPlus size={14} className="text-violet-500" />,
    general: <Bell size={14} className="text-gray-400" />,
  };

  const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications();
        }}
        className="relative p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center min-w-[18px] h-[18px] px-1">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden z-50 animate-scale-in">
          <div className="p-3 border-b border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
            <h3 className="font-bold text-sm text-gray-900 dark:text-white">
              Notifications
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <CheckCheck size={12} />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-400">
                No notifications
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className={`flex gap-3 p-3 border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors cursor-pointer group ${
                    !n.read ? "bg-indigo-50/50 dark:bg-indigo-900/10" : ""
                  }`}
                  onClick={() => {
                    if (!n.read) markRead(n._id);
                    if (n.task && typeof n.task === "object") {
                      setIsOpen(false);
                    }
                  }}
                >
                  <div className="mt-0.5 shrink-0">
                    {typeIcons[n.type] || typeIcons.general}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {n.title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                      {n.message}
                    </p>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      {timeAgo(n.createdAt)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    {!n.read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markRead(n._id);
                        }}
                        className="p-1 text-gray-400 hover:text-emerald-500"
                        title="Mark read"
                      >
                        <Check size={12} />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotif(n._id);
                      }}
                      className="p-1 text-gray-400 hover:text-red-500"
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
