import { Request, Response } from "express";
import TaskTemplate from "../models/template.model";

// GET /api/templates
export const getTemplates = async (req: Request, res: Response) => {
  try {
    const templates = await TaskTemplate.find({ user: (req as any).user.id })
      .populate("labels", "name color")
      .sort({ createdAt: -1 });
    res.json(templates);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/templates
export const createTemplate = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      priority,
      tags,
      subtasks,
      estimatedMinutes,
      labels,
    } = req.body;
    if (!name?.trim())
      return res.status(400).json({ message: "Template name is required" });

    const template = await TaskTemplate.create({
      name: name.trim(),
      description: description || "",
      priority: priority || "medium",
      tags: tags || [],
      subtasks: (subtasks || []).map((s: any) => ({ title: s.title || s })),
      estimatedMinutes: estimatedMinutes || undefined,
      labels: labels || [],
      user: (req as any).user.id,
    });

    const populated = await template.populate("labels", "name color");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/templates/from-task/:taskId  — create template from existing task
export const createFromTask = async (req: Request, res: Response) => {
  try {
    const Task = (await import("../models/task.model")).default;
    const task = await Task.findOne({
      _id: req.params.taskId,
      user: (req as any).user.id,
    });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const template = await TaskTemplate.create({
      name: req.body.name || `Template: ${task.title}`,
      description: task.description || "",
      priority: task.priority || "medium",
      tags: task.tags || [],
      subtasks: (task.subtasks || []).map((s) => ({ title: s.title })),
      estimatedMinutes: task.estimatedMinutes,
      labels: task.labels || [],
      user: (req as any).user.id,
    });

    const populated = await template.populate("labels", "name color");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/templates/:id/use  — create task from template
export const useTemplate = async (req: Request, res: Response) => {
  try {
    const template = await TaskTemplate.findOne({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!template)
      return res.status(404).json({ message: "Template not found" });

    const Task = (await import("../models/task.model")).default;
    const task = await Task.create({
      title: req.body.title || template.name,
      description: template.description,
      priority: template.priority,
      tags: template.tags,
      subtasks: template.subtasks.map((s) => ({
        title: s.title,
        completed: false,
      })),
      estimatedMinutes: template.estimatedMinutes,
      labels: template.labels,
      dueDate: req.body.dueDate || undefined,
      user: (req as any).user.id,
    });

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/templates/:id
export const updateTemplate = async (req: Request, res: Response) => {
  try {
    const template = await TaskTemplate.findOne({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!template)
      return res.status(404).json({ message: "Template not found" });

    const fields = [
      "name",
      "description",
      "priority",
      "tags",
      "subtasks",
      "estimatedMinutes",
      "labels",
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) (template as any)[f] = req.body[f];
    });
    await template.save();
    const populated = await template.populate("labels", "name color");
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/templates/:id
export const deleteTemplate = async (req: Request, res: Response) => {
  try {
    const template = await TaskTemplate.findOneAndDelete({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!template)
      return res.status(404).json({ message: "Template not found" });
    res.json({ message: "Template deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
