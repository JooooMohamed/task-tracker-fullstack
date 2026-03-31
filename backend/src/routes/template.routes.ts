import express from "express";
import { protect } from "../middleware/auth.middleware";
import {
  getTemplates,
  createTemplate,
  createFromTask,
  useTemplate,
  updateTemplate,
  deleteTemplate,
} from "../controllers/template.controller";

const router = express.Router();

router.use(protect);
router.get("/", getTemplates);
router.post("/", createTemplate);
router.post("/from-task/:taskId", createFromTask);
router.post("/:id/use", useTemplate);
router.put("/:id", updateTemplate);
router.delete("/:id", deleteTemplate);

export default router;
