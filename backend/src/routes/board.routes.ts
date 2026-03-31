import express from "express";
import {
  createBoard,
  getBoards,
  getBoard,
  updateBoard,
  deleteBoard,
  inviteMember,
  acceptInvite,
  removeMember,
  getBoardTasks,
  createBoardTask,
  assignTask,
} from "../controllers/board.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();
router.use(protect);

router.get("/", getBoards);
router.post("/", createBoard);
router.get("/:id", getBoard);
router.put("/:id", updateBoard);
router.delete("/:id", deleteBoard);

// Members
router.post("/:id/invite", inviteMember);
router.post("/invite/:token/accept", acceptInvite);
router.delete("/:id/members/:memberId", removeMember);

// Board tasks
router.get("/:id/tasks", getBoardTasks);
router.post("/:id/tasks", createBoardTask);
router.put("/tasks/:taskId/assign", assignTask);

export default router;
