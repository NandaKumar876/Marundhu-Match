import { z } from "zod";
export const packSchema = z.object({
  id: z.uuid(),
  name: z.enum(["Demo Alpha", "Demo Beta"]),
  shape: z.enum(["circle", "triangle"]),
  quantity: z.number().int().min(1).max(3),
  time: z.enum(["morning", "afternoon", "night"]),
  days: z.number().int().min(1).max(7),
  reviewed: z.literal(true),
});
export const approvedSchema = z
  .object({
    id: z.uuid(),
    packs: z.array(packSchema).min(1).max(2),
    expires: z
      .number()
      .refine((n) => n > Date.now() && n < Date.now() + 8 * 86400000),
  })
  .refine(
    (p) =>
      new Set(p.packs.map((x) => x.name)).size === p.packs.length &&
      new Set(p.packs.map((x) => x.shape)).size === p.packs.length &&
      new Set(p.packs.map((x) => x.id)).size === p.packs.length,
    "Duplicate medicines",
  );
