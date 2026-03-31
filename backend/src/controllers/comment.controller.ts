import { Response } from "express";
import Comment from "../models/comment.model";
import Task from "../models/task.model";
import Activity from "../models/activity.model";
import { AuthRequest } from "../middleware/auth.middleware";

/** GET /api/comments/task/:taskId — get all comments for a task */
export const getComments = async (req: AuthRequest, res: Response) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId })
      .populate("user", "name email")
      .sort({ createdAt: 1 });

    return res.json(comments);
  } catch (error) {
    console.error("Get comments error:", error);
    return res.status(500).json({ message: "Failed to get comments" });
  }
};

/** POST /api/comments/task/:taskId — add a comment */
export const addComment = async (req: AuthRequest, res: Response) => {
  try {
    const { text } = req.body;
    if (!text?.trim())
      return res.status(400).json({ message: "Comment text is required" });

    // Verify the task exists and user has access
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const comment = await Comment.create({
      task: req.params.taskId,
      user: req.user!._id,
      text: text.trim(),
    });

    // Log activity
    await Activity.create({
      task: req.params.taskId,
      user: req.user!._id,
      action: "comment_added",
      details: text.trim().substring(0, 80),
    });

    const populated = await comment.populate("user", "name email");
    return res.status(201).json(populated);
  } catch (error) {
    console.error("Add comment error:", error);
    return res.status(500).json({ message: "Failed to add comment" });
  }
};

/** PUT /api/comments/:id — edit a comment */
export const updateComment = async (req: AuthRequest, res: Response) => {
  try {
    const { text } = req.body;
    if (!text?.trim())
      return res.status(400).json({ message: "Comment text is required" });

    const comment = await Comment.findOneAndUpdate(
      { _id: req.params.id, user: req.user!._id },
      { text: text.trim() },
      { new: true },
    ).populate("user", "name email");

    if (!comment)
      return res
        .status(404)
        .json({ message: "Comment not found or not yours" });

    return res.json(comment);
  } catch (error) {
    console.error("Update comment error:", error);
    return res.status(500).json({ message: "Failed to update comment" });
  }
};

/** DELETE /api/comments/:id — delete a comment */
export const deleteComment = async (req: AuthRequest, res: Response) => {
  try {
    const comment = await Comment.findOneAndDelete({
      _id: req.params.id,
      user: req.user!._id,
    });
    if (!comment)
      return res
        .status(404)
        .json({ message: "Comment not found or not yours" });

    await Activity.create({
      task: comment.task,
      user: req.user!._id,
      action: "comment_deleted",
    });

    return res.status(204).end();
  } catch (error) {
    console.error("Delete comment error:", error);
    return res.status(500).json({ message: "Failed to delete comment" });
  }
};
