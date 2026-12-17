import { z } from "zod";

export const STORE_MANAGER_ROLE = "manager" as const;

/** Undangan pengelola cabang selalu menjadi Manager, termasuk saat role dihilangkan. */
export const storeManagerAssignmentSchema = z.object({
  action: z.literal("assign"),
  id: z.string().uuid(),
  email: z.string().email(),
  full_name: z.string().max(200).default(""),
  role: z.literal(STORE_MANAGER_ROLE).default(STORE_MANAGER_ROLE),
  redirect_to: z.string().url(),
});
