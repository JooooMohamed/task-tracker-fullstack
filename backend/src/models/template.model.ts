import mongoose, { Document, Schema } from "mongoose";

export interface ITemplateSubtask {
  title: string;
}

export interface ITaskTemplate extends Document {
  name: string;
  description?: string;
  priority: "low" | "medium" | "high";
  tags: string[];
  subtasks: ITemplateSubtask[];
  estimatedMinutes?: number;
  labels: mongoose.Types.ObjectId[];
  user: mongoose.Types.ObjectId;
}

const templateSubtaskSchema = new Schema<ITemplateSubtask>(
  { title: { type: String, required: true } },
  { _id: false },
);

const taskTemplateSchema = new Schema<ITaskTemplate>(
  {
    name: { type: String, required: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    tags: [{ type: String }],
    subtasks: [templateSubtaskSchema],
    estimatedMinutes: { type: Number, min: 1, max: 480 },
    labels: [{ type: Schema.Types.ObjectId, ref: "Label" }],
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

taskTemplateSchema.index({ user: 1 });

export default mongoose.model<ITaskTemplate>(
  "TaskTemplate",
  taskTemplateSchema,
);
