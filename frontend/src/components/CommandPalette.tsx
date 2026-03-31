import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/router";
import { useDarkMode } from "@/context/DarkModeContext";
import { ITask } from "@/types/task";
import {
  Search,
  Moon,
  Sun,
  Home,
  Timer,
  BarChart3,
  Users,
  Zap,
  User,
  Plus,
  FileText,
  Tag,
  LogOut,
  Command,
  ArrowRight,
} from "lucide-react";

interface Action {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
  category: "navigation" | "action" | "task";
}

interface Props {
  tasks: ITask[];
  onOpenTemplates: () => void;
  onOpenLabels: () => void;
  onLogout: () => void;
  onSelectTask: (task: ITask) => void;
}

export default function CommandPalette({
  tasks,
  onOpenTemplates,
  onOpenLabels,
  onLogout,
  onSelectTask,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useDarkMode();

  const baseActions: Action[] = [
    {
      id: "nav-home",
      label: "Go to Dashboard",
      icon: <Home size={16} />,
      action: () => router.push("/"),
      category: "navigation",
    },
    {
      id: "nav-focus",
      label: "Go to Focus Timer",
      icon: <Timer size={16} />,
      action: () => router.push("/focus"),
      category: "navigation",
    },
    {
      id: "nav-analytics",
      label: "Go to Analytics",
      icon: <BarChart3 size={16} />,
      action: () => router.push("/analytics"),
      category: "navigation",
    },
    {
      id: "nav-boards",
      label: "Go to Boards",
      icon: <Users size={16} />,
      action: () => router.push("/boards"),
      category: "navigation",
    },
    {
      id: "nav-planner",
      label: "Go to AI Planner",
      icon: <Zap size={16} />,
      action: () => router.push("/planner"),
      category: "navigation",
    },
    {
      id: "nav-profile",
      label: "Go to Profile",
      icon: <User size={16} />,
      action: () => router.push("/profile"),
      category: "navigation",
    },
    {
      id: "act-darkmode",
      label: darkMode ? "Switch to Light Mode" : "Switch to Dark Mode",
      icon: darkMode ? <Sun size={16} /> : <Moon size={16} />,
      action: toggleDarkMode,
      category: "action",
    },
    {
      id: "act-templates",
      label: "Open Templates",
      description: "Create tasks from templates",
      icon: <FileText size={16} />,
      action: onOpenTemplates,
      category: "action",
    },
    {
      id: "act-labels",
      label: "Manage Labels",
      description: "Create and edit task labels",
      icon: <Tag size={16} />,
      action: onOpenLabels,
      category: "action",
    },
    {
      id: "act-logout",
      label: "Logout",
      icon: <LogOut size={16} />,
      action: onLogout,
      category: "action",
    },
  ];

  const taskActions: Action[] = tasks
    .filter((t) => t.title.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 8)
    .map((t) => ({
      id: `task-${t._id}`,
      label: t.title,
      description: t.status,
      icon: <ArrowRight size={16} />,
      action: () => onSelectTask(t),
      category: "task" as const,
    }));

  const filtered = query
    ? [
        ...baseActions.filter(
          (a) =>
            a.label.toLowerCase().includes(query.toLowerCase()) ||
            a.description?.toLowerCase().includes(query.toLowerCase()),
        ),
        ...taskActions,
      ]
    : baseActions;

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keyboard shortcut: Cmd+K or Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
        setQuery("");
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Arrow key navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
      setIsOpen(false);
    }
  };

  // Scroll selected into view
  useEffect(() => {
    const el = listRef.current?.children[selectedIndex] as HTMLElement;
    el?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  const execute = (action: Action) => {
    action.action();
    setIsOpen(false);
  };

  if (!isOpen) return null;

  const categoryLabels: Record<string, string> = {
    navigation: "Navigate",
    action: "Actions",
    task: "Tasks",
  };

  // Group by category
  const grouped: Record<string, Action[]> = {};
  filtered.forEach((a) => {
    if (!grouped[a.category]) grouped[a.category] = [];
    grouped[a.category].push(a);
  });

  let globalIdx = -1;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-black/50 backdrop-blur-sm"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200/50 dark:border-gray-700/50">
          <Search size={18} className="text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search tasks, navigate, or run actions..."
            className="flex-1 bg-transparent border-none outline-none text-gray-900 dark:text-white placeholder-gray-400 text-sm"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <kbd className="hidden sm:flex items-center gap-0.5 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-[10px] text-gray-400 font-mono">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-72 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-400">
              No results for &ldquo;{query}&rdquo;
            </div>
          ) : (
            Object.entries(grouped).map(([cat, actions]) => (
              <div key={cat}>
                <div className="px-4 pt-2 pb-1">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                    {categoryLabels[cat] || cat}
                  </span>
                </div>
                {actions.map((action) => {
                  globalIdx++;
                  const idx = globalIdx;
                  return (
                    <button
                      key={action.id}
                      onClick={() => execute(action)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        selectedIndex === idx
                          ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      }`}
                    >
                      <span
                        className={
                          selectedIndex === idx
                            ? "text-indigo-500"
                            : "text-gray-400"
                        }
                      >
                        {action.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium">
                          {action.label}
                        </span>
                        {action.description && (
                          <span className="text-xs text-gray-400 ml-2">
                            {action.description}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-gray-200/50 dark:border-gray-700/50 flex items-center gap-4 text-[10px] text-gray-400">
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded font-mono">
              ↑↓
            </kbd>{" "}
            Navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded font-mono">
              ↵
            </kbd>{" "}
            Select
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded font-mono">
              ⌘K
            </kbd>{" "}
            Toggle
          </span>
        </div>
      </div>
    </div>
  );
}
