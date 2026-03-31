import { useState, useEffect } from "react";
import api from "@/utils/api";
import toast from "react-hot-toast";
import { ITaskTemplate, ILabel } from "@/types/task";
import {
  X,
  Copy,
  Plus,
  Trash2,
  FileText,
  Tag,
  Clock,
  ChevronDown,
} from "lucide-react";

interface Props {
  onClose: () => void;
  onTaskCreated: () => void;
}

export default function TemplateManager({ onClose, onTaskCreated }: Props) {
  const [templates, setTemplates] = useState<ITaskTemplate[]>([]);
  const [labels, setLabels] = useState<ILabel[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  // Create form
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [tags, setTags] = useState("");
  const [subtaskInput, setSubtaskInput] = useState("");
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [estimatedMinutes, setEstimatedMinutes] = useState("");

  // Use template
  const [useTemplateId, setUseTemplateId] = useState<string | null>(null);
  const [useTitle, setUseTitle] = useState("");
  const [useDueDate, setUseDueDate] = useState("");

  const fetchAll = async () => {
    try {
      const [tRes, lRes] = await Promise.all([
        api.get("/api/templates"),
        api.get("/api/labels"),
      ]);
      setTemplates(tRes.data);
      setLabels(lRes.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const createTemplate = async () => {
    if (!name.trim()) return toast.error("Template name required");
    try {
      await api.post("/api/templates", {
        name: name.trim(),
        description,
        priority,
        tags: tags ? tags.split(",").map((t) => t.trim()) : [],
        subtasks: subtasks.map((s) => ({ title: s })),
        estimatedMinutes: estimatedMinutes
          ? parseInt(estimatedMinutes)
          : undefined,
      });
      toast.success("Template created!");
      setShowCreate(false);
      resetForm();
      fetchAll();
    } catch {
      toast.error("Failed to create template");
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      await api.delete(`/api/templates/${id}`);
      toast.success("Template deleted");
      fetchAll();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const useTemplate = async (id: string) => {
    try {
      await api.post(`/api/templates/${id}/use`, {
        title: useTitle || undefined,
        dueDate: useDueDate || undefined,
      });
      toast.success("Task created from template!");
      setUseTemplateId(null);
      setUseTitle("");
      setUseDueDate("");
      onTaskCreated();
    } catch {
      toast.error("Failed to create task");
    }
  };

  const resetForm = () => {
    setName("");
    setDescription("");
    setPriority("medium");
    setTags("");
    setSubtasks([]);
    setSubtaskInput("");
    setEstimatedMinutes("");
  };

  const addSubtask = () => {
    if (subtaskInput.trim()) {
      setSubtasks((prev) => [...prev, subtaskInput.trim()]);
      setSubtaskInput("");
    }
  };

  const priorityColors = {
    low: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
    medium:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
    high: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FileText size={18} className="text-indigo-500" />
            Task Templates
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowCreate(!showCreate)}
              className="text-xs btn-primary px-3 py-1.5 flex items-center gap-1"
            >
              <Plus size={14} />
              New
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Create Form */}
          {showCreate && (
            <div className="space-y-3 p-4 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-xl border border-indigo-200/50 dark:border-indigo-800/30">
              <input
                className="input-field text-sm"
                placeholder="Template name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <textarea
                className="input-field text-sm resize-none"
                rows={2}
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="flex gap-2">
                <select
                  className="input-field text-sm flex-1"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <input
                  type="number"
                  className="input-field text-sm w-24"
                  placeholder="Est. min"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                />
              </div>
              <input
                className="input-field text-sm"
                placeholder="Tags (comma separated)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
              <div>
                <div className="flex gap-2 mb-2">
                  <input
                    className="input-field text-sm flex-1"
                    placeholder="Add subtask..."
                    value={subtaskInput}
                    onChange={(e) => setSubtaskInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSubtask()}
                  />
                  <button
                    onClick={addSubtask}
                    className="btn-secondary text-xs px-3"
                  >
                    Add
                  </button>
                </div>
                {subtasks.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 py-1"
                  >
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                    <span className="flex-1">{s}</span>
                    <button
                      onClick={() =>
                        setSubtasks((p) => p.filter((_, j) => j !== i))
                      }
                      className="text-gray-400 hover:text-red-500"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={createTemplate}
                  className="btn-primary text-sm px-4 py-2"
                >
                  Create Template
                </button>
                <button
                  onClick={() => {
                    setShowCreate(false);
                    resetForm();
                  }}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Templates List */}
          {loading ? (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8">
              <FileText
                size={32}
                className="mx-auto text-gray-300 dark:text-gray-600 mb-2"
              />
              <p className="text-sm text-gray-400">No templates yet</p>
            </div>
          ) : (
            templates.map((t) => (
              <div
                key={t._id}
                className="p-4 bg-gray-50 dark:bg-gray-800/80 rounded-xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                    {t.name}
                  </h4>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setUseTemplateId(
                          useTemplateId === t._id ? null : t._id,
                        );
                        setUseTitle(t.name);
                      }}
                      className="p-1.5 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                      title="Use template"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      onClick={() => deleteTemplate(t._id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {t.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {t.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${priorityColors[t.priority]}`}
                  >
                    {t.priority}
                  </span>
                  {t.estimatedMinutes && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center gap-0.5">
                      <Clock size={8} />
                      {t.estimatedMinutes}m
                    </span>
                  )}
                  {t.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded-full"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                {t.subtasks.length > 0 && (
                  <div className="text-xs text-gray-400">
                    {t.subtasks.length} subtask
                    {t.subtasks.length !== 1 ? "s" : ""}
                  </div>
                )}

                {/* Use template form */}
                {useTemplateId === t._id && (
                  <div className="flex gap-2 mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                    <input
                      className="input-field flex-1 text-sm py-1.5"
                      placeholder="Task title (optional)"
                      value={useTitle}
                      onChange={(e) => setUseTitle(e.target.value)}
                    />
                    <input
                      type="date"
                      className="input-field text-sm py-1.5 w-36"
                      value={useDueDate}
                      onChange={(e) => setUseDueDate(e.target.value)}
                    />
                    <button
                      onClick={() => useTemplate(t._id)}
                      className="btn-primary text-xs px-3"
                    >
                      Create
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
