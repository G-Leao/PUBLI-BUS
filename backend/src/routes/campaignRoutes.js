import { Router } from "express";
import { validate, z } from "../middlewares/validate.js";
import { requireRole } from "../middlewares/rbacMiddleware.js";
import * as ctrl from "../controllers/campaignController.js";
import mediaRoutes from "./mediaRoutes.js";

const router = Router();

router.use(requireRole("ADMIN", "OPERATOR", "ADVERTISER"));

const relSchema = z.array(z.string().uuid()).optional();

const createSchema = z.object({
  advertiserId: z.string().uuid().optional(),
  name: z.string().min(2, "Nome é obrigatório").max(200),
  description: z.string().max(2000).optional().nullable(),
  startDate: z.coerce.date().optional().nullable(),
  endDate: z.coerce.date().optional().nullable(),
  budget: z.coerce.number().min(0).max(100000000).optional(),
  status: z
    .enum(["DRAFT", "SCHEDULED", "ACTIVE", "PAUSED", "FINISHED", "CANCELLED"])
    .optional(),
  durationSeconds: z.coerce.number().int().min(0).max(3600).optional(),
  displayStartTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Janela precisa estar no formato HH:MM")
    .optional()
    .nullable(),
  displayEndTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Janela precisa estar no formato HH:MM")
    .optional()
    .nullable(),
  displayWeekdays: z
    .array(z.number().int().min(0).max(6))
    .optional(),
  busIds: relSchema,
  spaceIds: relSchema,
  mediaUrl: z.string().url().refine((v) => /^https?:\/\//i.test(v), "mediaUrl precisa ser http ou https").optional().nullable(),
  mediaType: z.string().optional().nullable(),
  mediaFileName: z.string().optional().nullable(),
  mediaFileSize: z.coerce.number().min(0).max(524288000).optional().nullable(),
});

const updateSchema = createSchema.partial();

const statusSchema = z.object({
  status: z.enum(["DRAFT", "SCHEDULED", "ACTIVE", "PAUSED", "FINISHED", "CANCELLED"]),
});

router.get("/", ctrl.list);
router.get("/:id", ctrl.getOne);
router.post("/", validate(createSchema), ctrl.create);
router.put("/:id", validate(updateSchema), ctrl.update);
router.delete("/:id", ctrl.remove);
router.patch("/:id/status", validate(statusSchema), ctrl.updateStatus);

router.use("/:campaignId/media", mediaRoutes);

export default router;