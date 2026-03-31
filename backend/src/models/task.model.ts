import mongoose, { Document, Schema } from "mongoose";

export interface ISubtask {
  title: string;
  completed: boolean;
}

export interface ITask extends Document {
  title: string;
  description?: string;
  status: "pending" | "in-progress" | "completed";
  priority?: "low" | "medium" | "high";
  dueDate?: Date;
  tags?: string[];
  order?: number;
  estimatedMinutes?: number;
  subtasks?: ISubtask[];
  // Recurrence
  recurrence?: "none" | "daily" | "weekly" | "monthly";
  recurrenceEndDate?: Date;
  parentTaskId?: mongoose.Types.ObjectId; // link to original recurring task
  // Collaboration
  board?: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId;
  // Dependencies
  dependencies?: mongoose.Types.ObjectId[]; // tasks that must be completed first
  // Focus tracking
  actualMinutes?: number; // total focus time spent
  // Labels
  labels?: mongoose.Types.ObjectId[];
  // Attachments
  attachments?: {
    name: string;
    url: string;
    type: string;
    size: number;
    uploadedAt: Date;
  }[];
  user: mongoose.Types.ObjectId;
}

const subtaskSchema = new Schema<ISubtask>(
  {
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  { _id: true },
);

const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true },
    description: String,
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    dueDate: Date,
    tags: [{ type: String }],
    order: { type: Number, default: 0 },
    estimatedMinutes: { type: Number, min: 1, max: 480 },
    subtasks: [subtaskSchema],
    // Recurrence
    recurrence: {
      type: String,
      enum: ["none", "daily", "weekly", "monthly"],
      default: "none",
    },
    recurrenceEndDate: Date,
    parentTaskId: { type: Schema.Types.ObjectId, ref: "Task" },
    // Collaboration
    board: { type: Schema.Types.ObjectId, ref: "Board" },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    // Dependencies
    dependencies: [{ type: Schema.Types.ObjectId, ref: "Task" }],
    // Focus tracking
    actualMinutes: { type: Number, default: 0 },
    // Labels
    labels: [{ type: Schema.Types.ObjectId, ref: "Label" }],
    // Attachments
    attachments: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        type: { type: String },
        size: { type: Number },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export default mongoose.model<ITask>("Task", taskSchema);
