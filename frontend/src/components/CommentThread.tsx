import { useState, useEffect } from "react";
import api from "@/utils/api";
import toast from "react-hot-toast";
import { IComment } from "@/types/task";
import { Send, Edit3, Trash2, MessageCircle } from "lucide-react";

interface Props {
  taskId: string;
}

export default function CommentThread({ taskId }: Props) {
  const [comments, setComments] = useState<IComment[]>([]);
  const [newText, setNewText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchComments = async () => {
    try {
      const res = await api.get(`/api/comments/task/${taskId}`);
      setComments(res.data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [taskId]);

  const addComment = async () => {
    if (!newText.trim()) return;
    try {
      const res = await api.post(`/api/comments/task/${taskId}`, {
        text: newText.trim(),
      });
      setComments((prev) => [...prev, res.data]);
      setNewText("");
    } catch {
      toast.error("Failed to add comment");
    }
  };

  const updateComment = async (id: string) => {
    if (!editText.trim()) return;
    try {
      const res = await api.put(`/api/comments/${id}`, {
        text: editText.trim(),
      });
      setComments((prev) => prev.map((c) => (c._id === id ? res.data : c)));
      setEditingId(null);
    } catch {
      toast.error("Failed to update comment");
    }
  };

  const deleteComment = async (id: string) => {
    try {
      await api.delete(`/api/comments/${id}`);
      setComments((prev) => prev.filter((c) => c._id !== id));
    } catch {
      toast.error("Failed to delete comment");
    }
  };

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
        <MessageCircle size={14} className="text-indigo-500" />
        Comments ({comments.length})
      </h4>

      {loading ? (
        <div className="flex justify-center py-3">
          <div className="w-4 h-4 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {comments.map((comment) => (
            <div
              key={comment._id}
              className="p-2.5 bg-gray-50/80 dark:bg-gray-800/80 rounded-xl text-sm group"
            >
              {editingId === comment._id ? (
                <div className="flex gap-2">
                  <input
                    className="input-field flex-1 text-sm py-1.5"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && updateComment(comment._id)
                    }
                    autoFocus
                  />
                  <button
                    onClick={() => updateComment(comment._id)}
                    className="text-emerald-600 dark:text-emerald-400 text-xs font-medium"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-gray-400 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white text-[10px] font-bold">
                      {comment.user.name?.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium text-gray-800 dark:text-gray-200 text-xs">
                      {comment.user.name}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {timeAgo(comment.createdAt)}
                    </span>
                    <div className="ml-auto flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          setEditingId(comment._id);
                          setEditText(comment.text);
                        }}
                        className="p-1 text-gray-400 hover:text-indigo-500 transition-colors"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        onClick={() => deleteComment(comment._id)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 pl-7">
                    {comment.text}
                  </p>
                </>
              )}
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-2">
              No comments yet
            </p>
          )}
        </div>
      )}

      {/* Add Comment */}
      <div className="flex gap-2">
        <input
          className="input-field flex-1 text-sm py-2"
          placeholder="Add a comment..."
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addComment()}
        />
        <button
          onClick={addComment}
          disabled={!newText.trim()}
          className="p-2 btn-primary disabled:opacity-40"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
