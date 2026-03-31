import mongoose, { Document, Schema } from "mongoose";

export interface ILabel extends Document {
  name: string;
  color: string;
  user: mongoose.Types.ObjectId;
}

const labelSchema = new Schema<ILabel>(
  {
    name: { type: String, required: true, maxlength: 30 },
    color: {
      type: String,
      required: true,
      default: "#6366f1",
      match: /^#[0-9a-fA-F]{6}$/,
    },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

labelSchema.index({ user: 1 });

export default mongoose.model<ILabel>("Label", labelSchema);
