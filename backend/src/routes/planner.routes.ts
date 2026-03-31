import express from "express";
import { generateDailyPlan } from "../controllers/planner.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();

router.use(protect);

router.post("/generate", generateDailyPlan);

export default router;
