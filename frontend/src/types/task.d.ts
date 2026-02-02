export interface ITask {
  _id: string;
  title: string;
  description?: string;
  status: "pending" | "in-progress" | "completed";
  user: string; // ObjectId → string for frontend
  createdAt?: string;
  updatedAt?: string;
}
