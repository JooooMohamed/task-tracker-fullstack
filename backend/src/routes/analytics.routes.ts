import express from "express";
import { getDashboard } from "../controllers/analytics.controller";
import { protect } from "../middleware/auth.middleware";

const router = express.Router();
router.use(protect);

router.get("/dashboard", getDashboard);

export default router;
