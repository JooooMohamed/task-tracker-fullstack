import mongoose, { Document, Schema } from "mongoose";

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  type:
    | "due_soon"
    | "overdue"
    | "task_completed"
    | "comment"
    | "assigned"
    | "dependency_resolved"
    | "board_invite"
    | "general";
  title: string;
  message: string;
  task?: mongoose.Types.ObjectId;
  read: boolean;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "due_soon",
        "overdue",
        "task_completed",
        "comment",
        "assigned",
        "dependency_resolved",
        "board_invite",
        "general",
      ],
      default: "general",
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    task: { type: Schema.Types.ObjectId, ref: "Task" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });

export default mongoose.model<INotification>(
  "Notification",
  notificationSchema,
);
