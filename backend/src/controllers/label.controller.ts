import { Request, Response } from "express";
import Label from "../models/label.model";

// GET /api/labels
export const getLabels = async (req: Request, res: Response) => {
  try {
    const labels = await Label.find({ user: (req as any).user.id }).sort(
      "name",
    );
    res.json(labels);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/labels
export const createLabel = async (req: Request, res: Response) => {
  try {
    const { name, color } = req.body;
    if (!name?.trim())
      return res.status(400).json({ message: "Name is required" });

    const existing = await Label.findOne({
      user: (req as any).user.id,
      name: { $regex: new RegExp(`^${name.trim()}$`, "i") },
    });
    if (existing)
      return res.status(400).json({ message: "Label already exists" });

    const label = await Label.create({
      name: name.trim(),
      color: color || "#6366f1",
      user: (req as any).user.id,
    });
    res.status(201).json(label);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/labels/:id
export const updateLabel = async (req: Request, res: Response) => {
  try {
    const label = await Label.findOne({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!label) return res.status(404).json({ message: "Label not found" });

    if (req.body.name) label.name = req.body.name.trim();
    if (req.body.color) label.color = req.body.color;
    await label.save();
    res.json(label);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/labels/:id
export const deleteLabel = async (req: Request, res: Response) => {
  try {
    const label = await Label.findOneAndDelete({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!label) return res.status(404).json({ message: "Label not found" });

    // Remove label from all tasks
    const Task = (await import("../models/task.model")).default;
    await Task.updateMany(
      { labels: req.params.id },
      { $pull: { labels: req.params.id } },
    );

    res.json({ message: "Label deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
