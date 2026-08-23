import { z } from "zod";

export const createSubjectSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, "Slug must be lowercase, alphanumeric, and hyphenated"),
  description: z.string().optional(),
  iconName: z.string().optional(),
  colorHex: z.string().optional(),
});

export const updateSubjectSchema = createSubjectSchema.partial().omit({ slug: true });

export const createTopicSchema = z.object({
  subjectId: z.string().uuid(),
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
  orderIndex: z.number().int().optional(),
  difficultyBase: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  prerequisiteTopicId: z.string().uuid().optional(),
});

export const updateTopicSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  orderIndex: z.number().int().optional(),
  difficultyBase: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  prerequisiteTopicId: z.string().uuid().nullable().optional(),
});
