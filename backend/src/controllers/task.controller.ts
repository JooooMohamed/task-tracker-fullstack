import { Request, Response } from "express";
import Task from "../models/task.model";
import Activity from "../models/activity.model";
import { AuthRequest } from "../middleware/auth.middleware";

export const getTasks = async (req: AuthRequest, res: Response) => {
  console.log("Fetching tasks...");

  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query.limit as string) || 20),
  );
  const skip = (page - 1) * limit;

  const filter: any = { user: req.user?._id };

  // Optionally filter out board tasks from personal view
  if (req.query.personal === "true") {
    filter.board = { $exists: false };
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter).sort({ order: 1, createdAt: -1 }).skip(skip).limit(limit),
    Task.countDocuments(filter),
  ]);

  res.json({
    tasks,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
};

export const createTask = async (req: AuthRequest, res: Response) => {
  const lastTask = await Task.findOne({ user: req.user?._id })
    .sort({ order: -1, createdAt: -1 })
    .select("order");
  const nextOrder = (lastTask?.order ?? -1) + 1;
  const task = new Task({ ...req.body, user: req.user?._id, order: nextOrder });
  console.log(req.body, "req.body");
  await task.save();
  res.status(201).json(task);
};

/**
 * Helper: compute the next due date for a recurring task.
 */
function getNextDueDate(current: Date, recurrence: string): Date {
  const next = new Date(current);
  switch (recurrence) {
    case "daily":
      next.setDate(next.getDate() + 1);
      break;
    case "weekly":
      next.setDate(next.getDate() + 7);
      break;
    case "monthly":
      next.setMonth(next.getMonth() + 1);
      break;
  }
  return next;
}

export const updateTask = async (req: AuthRequest, res: Response) => {
  // Get previous state for activity logging
  const prevTask = await Task.findOne({
    _id: req.params.id,
    user: req.user?._id,
  });
  if (!prevTask) return res.status(404).json({ message: "Task not found" });

  // ── Block completion if dependencies are pending ──────────
  if (req.body.status === "completed" && prevTask.dependencies?.length) {
    const blockers = await Task.find({
      _id: { $in: prevTask.dependencies },
      status: { $ne: "completed" },
    }).select("title status");

    if (blockers.length > 0) {
      return res.status(400).json({
        message: `Cannot complete: blocked by ${blockers.length} task(s)`,
        blockers: blockers.map((b) => ({
          _id: b._id,
          title: b.title,
          status: b.status,
        })),
      });
    }
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user?._id },
    req.body,
    { new: true },
  );
  if (!task) return res.status(404).json({ message: "Task not found" });

  // ── Activity logging ──────────────────────────────────────
  const userId = req.user!._id;
  if (req.body.status && req.body.status !== prevTask.status) {
    await Activity.create({
      task: task._id,
      user: userId,
      action: "status_changed",
      details: `${prevTask.status} → ${req.body.status}`,
    });
  }
  if (req.body.priority && req.body.priority !== prevTask.priority) {
    await Activity.create({
      task: task._id,
      user: userId,
      action: "priority_changed",
      details: `${prevTask.priority || "medium"} → ${req.body.priority}`,
    });
  }
  if (
    req.body.assignedTo !== undefined &&
    String(req.body.assignedTo || "") !== String(prevTask.assignedTo || "")
  ) {
    await Activity.create({
      task: task._id,
      user: userId,
      action: req.body.assignedTo ? "assigned" : "unassigned",
    });
  }

  // ── Auto-create next recurring task if completed ──────────
  if (
    req.body.status === "completed" &&
    task.recurrence &&
    task.recurrence !== "none"
  ) {
    const nextDue = task.dueDate
      ? getNextDueDate(task.dueDate, task.recurrence)
      : getNextDueDate(new Date(), task.recurrence);

    // Only create if we haven't passed the recurrence end date
    const shouldCreate =
      !task.recurrenceEndDate || nextDue <= task.recurrenceEndDate;

    if (shouldCreate) {
      await Task.create({
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: nextDue,
        tags: task.tags,
        estimatedMinutes: task.estimatedMinutes,
        subtasks: task.subtasks?.map((s) => ({
          title: s.title,
          completed: false,
        })),
        recurrence: task.recurrence,
        recurrenceEndDate: task.recurrenceEndDate,
        parentTaskId: task.parentTaskId || task._id,
        user: task.user,
        board: task.board,
        assignedTo: task.assignedTo,
        order: (task.order ?? 0) + 1,
      });
    }
  }

  res.json(task);
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  const task = await Task.findOneAndDelete({
    _id: req.params.id,
    user: req.user?._id,
  });
  if (!task) return res.status(404).json({ message: "Task not found" });
  res.status(204).end();
};

export const reorderTasks = async (req: AuthRequest, res: Response) => {
  const orderedIds = req.body?.orderedIds as string[] | undefined;
  if (!Array.isArray(orderedIds)) {
    return res.status(400).json({ message: "orderedIds must be an array" });
  }
  const userId = req.user?._id;
  const bulkOps = orderedIds.map((id, index) => ({
    updateOne: {
      filter: { _id: id, user: userId },
      update: { order: index },
    },
  }));
  if (bulkOps.length > 0) {
    await Task.bulkWrite(bulkOps);
  }
  res.json({ success: true });
};

// ── Subtask Endpoints ───────────────────────────────────────

/** POST /api/tasks/:id/subtasks – add a subtask */
export const addSubtask = async (req: AuthRequest, res: Response) => {
  const { title } = req.body;
  if (!title?.trim())
    return res.status(400).json({ message: "Subtask title is required" });

  const task = await Task.findOne({ _id: req.params.id, user: req.user?._id });
  if (!task) return res.status(404).json({ message: "Task not found" });

  task.subtasks = task.subtasks || [];
  task.subtasks.push({ title: title.trim(), completed: false });
  await task.save();
  res.json(task);
};

/** PUT /api/tasks/:id/subtasks/:subtaskId – toggle / update subtask */
export const updateSubtask = async (req: AuthRequest, res: Response) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user?._id });
  if (!task) return res.status(404).json({ message: "Task not found" });

  const sub = (task.subtasks as any)?.id(req.params.subtaskId);
  if (!sub) return res.status(404).json({ message: "Subtask not found" });

  if (typeof req.body.completed === "boolean")
    sub.completed = req.body.completed;
  if (req.body.title) sub.title = req.body.title.trim();
  await task.save();
  res.json(task);
};

/** DELETE /api/tasks/:id/subtasks/:subtaskId */
export const deleteSubtask = async (req: AuthRequest, res: Response) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user?._id });
  if (!task) return res.status(404).json({ message: "Task not found" });

  task.subtasks = (task.subtasks || []).filter(
    (s: any) => s._id.toString() !== req.params.subtaskId,
  );
  await task.save();
  res.json(task);
};

// ── Dependency Endpoints ────────────────────────────────────

/** POST /api/tasks/:id/dependencies — add a dependency */
export const addDependency = async (req: AuthRequest, res: Response) => {
  try {
    const { dependencyId } = req.body;
    if (!dependencyId)
      return res.status(400).json({ message: "dependencyId is required" });

    if (dependencyId === req.params.id)
      return res
        .status(400)
        .json({ message: "A task cannot depend on itself" });

    const [task, depTask] = await Promise.all([
      Task.findOne({ _id: req.params.id, user: req.user?._id }),
      Task.findOne({ _id: dependencyId, user: req.user?._id }),
    ]);

    if (!task) return res.status(404).json({ message: "Task not found" });
    if (!depTask)
      return res.status(404).json({ message: "Dependency task not found" });

    // Check for circular dependency
    const visited = new Set<string>();
    const checkCircular = async (id: string): Promise<boolean> => {
      if (visited.has(id)) return false;
      visited.add(id);
      if (id === req.params.id) return true;
      const t = await Task.findById(id).select("dependencies");
      if (!t?.dependencies) return false;
      for (const dep of t.dependencies) {
        if (await checkCircular(dep.toString())) return true;
      }
      return false;
    };

    if (await checkCircular(dependencyId)) {
      return res.status(400).json({ message: "Circular dependency detected" });
    }

    // Add if not already present
    const deps = task.dependencies || [];
    if (deps.some((d) => d.toString() === dependencyId)) {
      return res.status(400).json({ message: "Dependency already exists" });
    }

    task.dependencies = [...deps, depTask._id];
    await task.save();

    await Activity.create({
      task: task._id,
      user: req.user!._id,
      action: "dependency_added",
      details: depTask.title,
    });

    res.json(task);
  } catch (error) {
    console.error("Add dependency error:", error);
    res.status(500).json({ message: "Failed to add dependency" });
  }
};

/** DELETE /api/tasks/:id/dependencies/:depId — remove a dependency */
export const removeDependency = async (req: AuthRequest, res: Response) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user?._id,
    });
    if (!task) return res.status(404).json({ message: "Task not found" });

    task.dependencies = (task.dependencies || []).filter(
      (d) => d.toString() !== req.params.depId,
    );
    await task.save();

    await Activity.create({
      task: task._id,
      user: req.user!._id,
      action: "dependency_removed",
    });

    res.json(task);
  } catch (error) {
    console.error("Remove dependency error:", error);
    res.status(500).json({ message: "Failed to remove dependency" });
  }
};

/** GET /api/tasks/:id/dependencies — get dependencies with their status */
export const getDependencies = async (req: AuthRequest, res: Response) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user?._id,
    }).populate("dependencies", "title status priority");

    if (!task) return res.status(404).json({ message: "Task not found" });

    // Also find tasks that depend on this task (dependents)
    const dependents = await Task.find({
      dependencies: task._id,
      user: req.user?._id,
    }).select("title status priority");

    res.json({
      dependencies: task.dependencies || [],
      dependents,
    });
  } catch (error) {
    console.error("Get dependencies error:", error);
    res.status(500).json({ message: "Failed to get dependencies" });
  }
};
