import mongoose, { Document, Schema } from "mongoose";

export interface IFocusSession extends Document {
  user: mongoose.Types.ObjectId;
  task: mongoose.Types.ObjectId;
  startTime: Date;
  endTime?: Date;
  duration: number; // actual minutes tracked
  type: "focus" | "break";
  completed: boolean; // did the user finish the full session?
}

const focusSessionSchema = new Schema<IFocusSession>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    task: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    startTime: { type: Date, required: true },
    endTime: Date,
    duration: { type: Number, default: 0 },
    type: { type: String, enum: ["focus", "break"], default: "focus" },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

focusSessionSchema.index({ user: 1, createdAt: -1 });
focusSessionSchema.index({ task: 1 });

export default mongoose.model<IFocusSession>(
  "FocusSession",
  focusSessionSchema,
);
