import { Router } from "express";
import { validate, z } from "../middlewares/validate.js";
import { requireRole } from "../middlewares/rbacMiddleware.js";
import * as ctrl from "../controllers/mediaController.js";

const router = Router();

// Fila e decisão de aprovação de arte: só operador e administrador revisam.
router.get(
  "/pending-reviews",
  requireRole("ADMIN", "OPERATOR"),
  ctrl.pendingReviews,
);

const reviewSchema = z.object({
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED", "REJECTED"]),
  reason: z.string().max(500).optional(),
});

router.patch(
  "/:id/review",
  requireRole("ADMIN", "OPERATOR"),
  validate(reviewSchema),
  ctrl.review,
);
router.get(
  "/:id/reviews",
  requireRole("ADMIN", "OPERATOR", "ADVERTISER"),
  ctrl.reviews,
);
router.delete("/:id", requireRole("ADMIN", "OPERATOR", "ADVERTISER"), ctrl.remove);

export default router;
