import { Router } from "express";
import { requireRole } from "../middlewares/rbacMiddleware.js";
import {
  getDashboardHandler,
  getOperationsHandler,
} from "../controllers/dashboardController.js";

const router = Router();

router.get("/", requireRole("ADMIN", "OPERATOR", "ADVERTISER"), getDashboardHandler);
router.get("/operations", requireRole("ADMIN", "OPERATOR"), getOperationsHandler);

export default router;