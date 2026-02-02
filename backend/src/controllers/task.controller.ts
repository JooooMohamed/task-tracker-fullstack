import { Request, Response } from "express";
import Task from "../models/task.model";
import { AuthRequest } from "../middleware/auth.middleware";

export const getTasks = async (req: AuthRequest, res: Response) => {
  console.log("Fetching tasks...");
  const tasks = await Task.find({ user: req.user?._id });
  res.json(tasks);
};

export const createTask = async (req: AuthRequest, res: Response) => {
  const task = new Task({ ...req.body, user: req.user?._id });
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
