import { Router } from "express";
import { validate, z } from "../middlewares/validate.js";
import { requireRole } from "../middlewares/rbacMiddleware.js";
import * as ctrl from "../controllers/impressionController.js";

const router = Router();

// Registro de exibição é prova de veiculação: só operador e administrador
// registram. Anunciante não pode forjar a própria prova de exibição.
router.post(
  "/",
  requireRole("ADMIN", "OPERATOR"),
  validate(
    z.object({
      campaignId: z.string().uuid(),
      tabletId: z.string().uuid(),
      durationSeconds: z.coerce.number().int().min(0).max(3600).default(0),
    }),
  ),
  ctrl.create,
);

export default router;