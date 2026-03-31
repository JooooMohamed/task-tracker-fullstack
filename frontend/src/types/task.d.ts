export interface ISubtask {
  _id: string;
  title: string;
  completed: boolean;
}

export interface ITask {
  _id: string;
  title: string;
  description?: string;
  status: "pending" | "in-progress" | "completed";
  priority?: "low" | "medium" | "high";
  dueDate?: string;
  tags?: string[];
  order?: number;
  estimatedMinutes?: number;
  actualMinutes?: number;
  subtasks?: ISubtask[];
  recurrence?: "none" | "daily" | "weekly" | "monthly";
  recurrenceEndDate?: string;
  parentTaskId?: string;
  board?: string;
  assignedTo?: { _id: string; name: string; email: string } | string;
  dependencies?: string[] | ITask[];
  labels?: string[] | ILabel[];
  attachments?: IAttachment[];
  user: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface IComment {
  _id: string;
  task: string;
  user: { _id: string; name: string; email: string };
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface IActivity {
  _id: string;
  task: string | { _id: string; title: string };
  user: { _id: string; name: string; email: string };
  action: string;
  details?: string;
  createdAt: string;
}

export interface IFocusSession {
  _id: string;
  user: string;
  task: string | { _id: string; title: string };
  startTime: string;
  endTime?: string;
  duration: number;
  type: "focus" | "break";
  completed: boolean;
  createdAt: string;
}

export interface IFocusStats {
  today: { minutes: number; sessions: number };
  allTime: { minutes: number; sessions: number };
  streak: number;
  weeklyTrend: { _id: string; totalMinutes: number; sessions: number }[];
}

export interface IBoard {
  _id: string;
  name: string;
  description?: string;
  owner: { _id: string; name: string; email: string };
  members: {
    user: { _id: string; name: string; email: string };
    role: "owner" | "admin" | "member";
    joinedAt: string;
  }[];
  invites: {
    email: string;
    role: "admin" | "member";
    invitedAt: string;
    token: string;
  }[];
  taskCount?: number;
  completedCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ILabel {
  _id: string;
  name: string;
  color: string;
  user: string;
  createdAt: string;
  updatedAt: string;
}

export interface IAttachment {
  _id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedAt: string;
}

export interface INotification {
  _id: string;
  user: string;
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
  task?: { _id: string; title: string } | string;
  read: boolean;
  createdAt: string;
}

export interface ITaskTemplate {
  _id: string;
  name: string;
  description?: string;
  priority: "low" | "medium" | "high";
  tags: string[];
  subtasks: { title: string }[];
  estimatedMinutes?: number;
  labels: ILabel[];
  user: string;
  createdAt: string;
  updatedAt: string;
}
