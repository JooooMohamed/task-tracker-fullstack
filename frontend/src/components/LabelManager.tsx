import { useState, useEffect } from "react";
import api from "@/utils/api";
import toast from "react-hot-toast";
import { ILabel } from "@/types/task";
import { Plus, X, Tag, Palette } from "lucide-react";

const PRESET_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

interface Props {
  onClose: () => void;
}

export default function LabelManager({ onClose }: Props) {
  const [labels, setLabels] = useState<ILabel[]>([]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#6366f1");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");

  const fetch = async () => {
    try {
      const res = await api.get("/api/labels");
      setLabels(res.data);
    } catch {}
  };

  useEffect(() => {
    fetch();
  }, []);

  const create = async () => {
    if (!newName.trim()) return;
    try {
      await api.post("/api/labels", { name: newName.trim(), color: newColor });
      setNewName("");
      toast.success("Label created");
      fetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed");
    }
  };

  const update = async (id: string) => {
    try {
      await api.put(`/api/labels/${id}`, { name: editName, color: editColor });
      setEditId(null);
      toast.success("Label updated");
      fetch();
    } catch {
      toast.error("Failed to update");
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/api/labels/${id}`);
      toast.success("Label deleted");
      fetch();
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Tag size={18} className="text-indigo-500" />
            Manage Labels
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Create new */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                className="input-field flex-1 text-sm"
                placeholder="Label name..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && create()}
              />
              <button
                onClick={create}
                disabled={!newName.trim()}
                className="btn-primary px-3 disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setNewColor(c)}
                  className={`w-6 h-6 rounded-full transition-all ${newColor === c ? "ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-gray-900" : ""}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Labels list */}
          <div className="space-y-2">
            {labels.map((label) => (
              <div
                key={label._id}
                className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800/80 rounded-xl group"
              >
                {editId === label._id ? (
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <input
                        className="input-field flex-1 text-sm"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        autoFocus
                      />
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setEditColor(c)}
                          className={`w-5 h-5 rounded-full transition-all ${editColor === c ? "ring-2 ring-offset-1 ring-gray-400 dark:ring-offset-gray-800" : ""}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => update(label._id)}
                        className="text-xs text-emerald-600 font-medium"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditId(null)}
                        className="text-xs text-gray-400"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ backgroundColor: label.color }}
                    />
                    <span className="flex-1 text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                      {label.name}
                    </span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          setEditId(label._id);
                          setEditName(label.name);
                          setEditColor(label.color);
                        }}
                        className="p-1 text-gray-400 hover:text-indigo-500 transition-colors"
                      >
                        <Palette size={14} />
                      </button>
                      <button
                        onClick={() => remove(label._id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {labels.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">
                No labels yet. Create your first one above!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
