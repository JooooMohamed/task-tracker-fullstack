import express from "express";
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  reorderTasks,
  addSubtask,
  updateSubtask,
  deleteSubtask,
  addDependency,
  removeDependency,
  getDependencies,
} from "../controllers/task.controller";
import {
  uploadAttachment,
  deleteAttachment,
  upload,
} from "../controllers/attachment.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

router.get("/", getTasks);
router.post("/", createTask);
router.put("/reorder", reorderTasks);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

// Subtask routes
router.post("/:id/subtasks", addSubtask);
router.put("/:id/subtasks/:subtaskId", updateSubtask);
router.delete("/:id/subtasks/:subtaskId", deleteSubtask);

// Dependency routes
router.get("/:id/dependencies", getDependencies);
router.post("/:id/dependencies", addDependency);
router.delete("/:id/dependencies/:depId", removeDependency);

// Attachment routes
router.post("/:id/attachments", upload.single("file"), uploadAttachment);
router.delete("/:id/attachments/:attachmentId", deleteAttachment);

export default router;
