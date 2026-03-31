import mongoose, { Document, Schema } from "mongoose";

export type ActivityAction =
  | "created"
  | "status_changed"
  | "priority_changed"
  | "assigned"
  | "unassigned"
  | "comment_added"
  | "comment_deleted"
  | "subtask_added"
  | "subtask_completed"
  | "dependency_added"
  | "dependency_removed"
  | "focus_completed";

export interface IActivity extends Document {
  task: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  action: ActivityAction;
  details?: string; // e.g. "status: pending → completed"
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    task: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: {
      type: String,
      required: true,
      enum: [
        "created",
        "status_changed",
        "priority_changed",
        "assigned",
        "unassigned",
        "comment_added",
        "comment_deleted",
        "subtask_added",
        "subtask_completed",
        "dependency_added",
        "dependency_removed",
        "focus_completed",
      ],
    },
    details: String,
  },
  { timestamps: true },
);

activitySchema.index({ task: 1, createdAt: -1 });
activitySchema.index({ user: 1, createdAt: -1 });

export default mongoose.model<IActivity>("Activity", activitySchema);
