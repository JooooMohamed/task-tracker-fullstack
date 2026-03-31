import mongoose, { Document, Schema } from "mongoose";

export interface IBoardMember {
  user: mongoose.Types.ObjectId;
  role: "owner" | "admin" | "member";
  joinedAt: Date;
}

export interface IBoard extends Document {
  name: string;
  description?: string;
  owner: mongoose.Types.ObjectId;
  members: IBoardMember[];
  invites: {
    email: string;
    role: "admin" | "member";
    invitedAt: Date;
    token: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const boardSchema = new Schema<IBoard>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        role: {
          type: String,
          enum: ["owner", "admin", "member"],
          default: "member",
        },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    invites: [
      {
        email: { type: String, required: true },
        role: { type: String, enum: ["admin", "member"], default: "member" },
        invitedAt: { type: Date, default: Date.now },
        token: { type: String, required: true },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model<IBoard>("Board", boardSchema);
