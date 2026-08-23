import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().min(2),
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"]).default("STUDENT"),
  preferredLanguage: z.enum(["ENGLISH", "HINDI", "GUJARATI"]).optional(),
  educationalLevel: z
    .enum(["GRADE_6", "GRADE_7", "GRADE_8", "GRADE_9", "GRADE_10", "GRADE_11", "GRADE_12"])
    .optional(),
  schoolName: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
