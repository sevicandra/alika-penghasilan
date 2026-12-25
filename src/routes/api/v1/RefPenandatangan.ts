import { Router } from "express";
import z from "zod";
import { RefPenandatanganControllerV1 } from "@/controllers/v1/refPenandatangan.controller";
import { authorizeScopes } from "@/middlewares/authenticate.middleware";
import { validateBody, validateQuery } from "@/middlewares/validate-request.middleware";

const router = Router();

const createSchema = z.object({
  kdsatker: z
    .string("kdsatker is required")
    .trim()
    .regex(/^[A-Z]{6}$/, "invalid format kdsatker [A-Z0-9]{6}"),
  id_jabatan: z.string("id_jabatan is required").trim().min(1, "id_jabatan is required"),
  jenis: z.enum(["KP4", "SKP"]),
});

const updateSchema = createSchema.partial();

const querySchema = z.object({
  limit: z.string().regex(/^\d+$/, "invalid format limit [0-9]").optional(),
  offset: z.string().regex(/^\d+$/, "invalid format offset [0-9]").optional(),
  keyword: z.string().trim().optional(),
  sort: z
    .string()
    .regex(/^-?[a-zA-Z_:]+(,-?[a-zA-Z_:]+)*$/, "invalid format sort")
    .optional(),
});

router.get(
  "/",
  authorizeScopes(["penghasilan.refpenandatangan.read"]),
  validateQuery(querySchema),
  RefPenandatanganControllerV1.getAll
);
router.get(
  "/Count",
  authorizeScopes(["penghasilan.refpenandatangan.read"]),
  validateQuery(querySchema),
  RefPenandatanganControllerV1.count
);
router.get(
  "/:id",
  authorizeScopes(["penghasilan.refpenandatangan.read"]),
  RefPenandatanganControllerV1.getById
);
router.post(
  "/",
  authorizeScopes(["penghasilan.refpenandatangan.write"]),
  validateBody(createSchema),
  RefPenandatanganControllerV1.create
);
router.patch(
  "/:id",
  authorizeScopes(["penghasilan.refpenandatangan.update"]),
  validateBody(updateSchema),
  RefPenandatanganControllerV1.update
);
router.delete(
  "/:id",
  authorizeScopes(["penghasilan.refpenandatangan.delete"]),
  RefPenandatanganControllerV1.delete
);

export default router;
