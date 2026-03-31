import { useState, useEffect } from "react";
import api from "@/utils/api";
import { IActivity } from "@/types/task";
import {
  Activity,
  CheckCircle2,
  ArrowRight,
  MessageSquare,
  Link2,
  Timer,
  UserPlus,
  UserMinus,
  ListPlus,
  Flag,
} from "lucide-react";

interface Props {
  taskId: string;
}

const actionIcons: Record<string, React.ReactNode> = {
  created: <ListPlus size={12} className="text-emerald-500" />,
  status_changed: <ArrowRight size={12} className="text-blue-500" />,
  priority_changed: <Flag size={12} className="text-amber-500" />,
  assigned: <UserPlus size={12} className="text-indigo-500" />,
  unassigned: <UserMinus size={12} className="text-gray-400" />,
  comment_added: <MessageSquare size={12} className="text-cyan-500" />,
  comment_deleted: <MessageSquare size={12} className="text-red-400" />,
  subtask_added: <ListPlus size={12} className="text-violet-500" />,
  subtask_completed: <CheckCircle2 size={12} className="text-emerald-500" />,
  dependency_added: <Link2 size={12} className="text-orange-500" />,
  dependency_removed: <Link2 size={12} className="text-gray-400" />,
  focus_completed: <Timer size={12} className="text-rose-500" />,
};

const actionLabels: Record<string, string> = {
  created: "created this task",
  status_changed: "changed status",
  priority_changed: "changed priority",
  assigned: "assigned",
  unassigned: "unassigned",
  comment_added: "added a comment",
  comment_deleted: "deleted a comment",
  subtask_added: "added a subtask",
  subtask_completed: "completed a subtask",
  dependency_added: "added a dependency",
  dependency_removed: "removed a dependency",
  focus_completed: "completed a focus session",
};

export default function ActivityFeed({ taskId }: Props) {
  const [activities, setActivities] = useState<IActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get(`/api/activity/task/${taskId}`);
        setActivities(res.data);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [taskId]);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <Activity size={14} className="text-indigo-500" />
        Activity
      </h4>

      {loading ? (
        <div className="flex justify-center py-3">
          <div className="w-4 h-4 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        </div>
      ) : activities.length === 0 ? (
        <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-2">
          No activity yet
        </p>
      ) : (
        <div className="relative space-y-0 max-h-60 overflow-y-auto">
          {/* Timeline line */}
          <div className="absolute left-[9px] top-2 bottom-2 w-px bg-gray-200 dark:bg-gray-700" />

          {activities.map((act) => (
            <div key={act._id} className="relative flex gap-3 py-1.5">
              <div className="w-[18px] h-[18px] rounded-full bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center z-10 shrink-0">
                {actionIcons[act.action] || (
                  <Activity size={10} className="text-gray-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {act.user.name}
                  </span>{" "}
                  {actionLabels[act.action] || act.action}
                  {act.details && (
                    <span className="text-gray-400 dark:text-gray-500">
                      {" "}
                      — {act.details}
                    </span>
                  )}
                </p>
                <span className="text-[10px] text-gray-400">
                  {timeAgo(act.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
