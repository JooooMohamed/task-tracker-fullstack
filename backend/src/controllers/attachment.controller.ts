import { Request, Response } from "express";
import Task from "../models/task.model";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer storage
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_req, file, cb) => {
    // Allow common file types
    const allowed =
      /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|txt|csv|zip|mp4|mp3/;
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    if (allowed.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error("File type not allowed"));
    }
  },
});

// POST /api/tasks/:id/attachments
export const uploadAttachment = async (req: Request, res: Response) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const task = await Task.findOne({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!task) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: "Task not found" });
    }

    const attachment = {
      name: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      type: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
    };

    task.attachments = task.attachments || [];
    task.attachments.push(attachment as any);
    await task.save();

    res.status(201).json(attachment);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/tasks/:id/attachments/:attachmentId
export const deleteAttachment = async (req: Request, res: Response) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: (req as any).user.id,
    });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const attachment = (task.attachments as any)?.id(req.params.attachmentId);
    if (!attachment)
      return res.status(404).json({ message: "Attachment not found" });

    // Delete file from disk
    const filePath = path.join(uploadDir, path.basename(attachment.url));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    (task.attachments as any).pull(req.params.attachmentId);
    await task.save();

    res.json({ message: "Attachment deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
