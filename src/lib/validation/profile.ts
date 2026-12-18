import { z } from "zod";

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must be 80 characters or fewer"),
  avatarUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^https:\/\/.+/.test(val),
      "Avatar URL must start with https://"
    )
    .optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
