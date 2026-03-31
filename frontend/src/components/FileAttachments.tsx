import { useState, useRef } from "react";
import { useTaskStore } from "@/store/taskStore";
import { IAttachment } from "@/types/task";
import {
  Paperclip,
  Upload,
  X,
  Download,
  FileText,
  Image as ImageIcon,
  Film,
  File,
  Trash2,
} from "lucide-react";

interface Props {
  taskId: string;
  attachments: IAttachment[];
  onUpdate?: () => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

const getIcon = (type: string) => {
  if (type.startsWith("image/"))
    return <ImageIcon size={14} className="text-emerald-500" />;
  if (type.startsWith("video/"))
    return <Film size={14} className="text-purple-500" />;
  if (type.includes("pdf"))
    return <FileText size={14} className="text-red-500" />;
  return <File size={14} className="text-gray-400" />;
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function FileAttachments({ taskId, attachments }: Props) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadAttachment = useTaskStore((s) => s.uploadAttachment);
  const deleteAttachmentAction = useTaskStore((s) => s.deleteAttachment);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    await uploadAttachment(taskId, file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const remove = async (attachmentId: string) => {
    await deleteAttachmentAction(taskId, attachmentId);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <Paperclip size={14} className="text-indigo-500" />
          Attachments ({attachments.length})
        </h4>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
        >
          {uploading ? (
            <div className="w-3 h-3 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          ) : (
            <Upload size={12} />
          )}
          Upload
        </button>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={upload}
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip,.mp4,.mp3"
        />
      </div>

      {attachments.length > 0 && (
        <div className="space-y-1.5">
          {attachments.map((att) => (
            <div
              key={att._id}
              className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800/80 rounded-xl text-sm group"
            >
              {getIcon(att.type)}
              <span className="flex-1 truncate text-gray-700 dark:text-gray-300">
                {att.name}
              </span>
              <span className="text-[10px] text-gray-400 shrink-0">
                {formatSize(att.size)}
              </span>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <a
                  href={`${API_BASE}${att.url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-gray-400 hover:text-indigo-500"
                  title="Download"
                >
                  <Download size={12} />
                </a>
                <button
                  onClick={() => remove(att._id)}
                  className="p-1 text-gray-400 hover:text-red-500"
                  title="Delete"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image previews */}
      {attachments.filter((a) => a.type.startsWith("image/")).length > 0 && (
        <div className="flex gap-2 flex-wrap mt-2">
          {attachments
            .filter((a) => a.type.startsWith("image/"))
            .map((att) => (
              <a
                key={att._id}
                href={`${API_BASE}${att.url}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-16 h-16 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:ring-2 ring-indigo-500 transition-all"
              >
                <img
                  src={`${API_BASE}${att.url}`}
                  alt={att.name}
                  className="w-full h-full object-cover"
                />
              </a>
            ))}
        </div>
      )}
    </div>
  );
}
