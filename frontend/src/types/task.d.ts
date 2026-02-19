export interface ITask {
  _id: string;
  title: string;
  description?: string;
  status: "pending" | "in-progress" | "completed";
  priority?: "low" | "medium" | "high";
  dueDate?: string;
  tags?: string[];
  order?: number;
  user: string; // ObjectId → string for frontend
  createdAt?: string;
  updatedAt?: string;
}
