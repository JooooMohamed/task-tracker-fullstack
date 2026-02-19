import { Request, Response } from "express";
import Task from "../models/task.model";
import { AuthRequest } from "../middleware/auth.middleware";

export const getTasks = async (req: AuthRequest, res: Response) => {
  console.log("Fetching tasks...");
  const tasks = await Task.find({ user: req.user?._id }).sort({
    order: 1,
    createdAt: -1,
  });
  res.json(tasks);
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

export const updateTask = async (req: AuthRequest, res: Response) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user?._id },
    req.body,
    { new: true },
  );
  if (!task) return res.status(404).json({ message: "Task not found" });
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
