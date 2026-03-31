import express from "express";
import { protect } from "../middleware/auth.middleware";
import {
  getLabels,
  createLabel,
  updateLabel,
  deleteLabel,
} from "../controllers/label.controller";

const router = express.Router();

router.use(protect);
router.get("/", getLabels);
router.post("/", createLabel);
router.put("/:id", updateLabel);
router.delete("/:id", deleteLabel);

export default router;
