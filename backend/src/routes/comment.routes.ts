import express from "express";
import {
  getComments,
  addComment,
  updateComment,
  deleteComment,
} from "../controllers/comment.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();
router.use(protect);

router.get("/task/:taskId", getComments);
router.post("/task/:taskId", addComment);
router.put("/:id", updateComment);
router.delete("/:id", deleteComment);

export default router;
