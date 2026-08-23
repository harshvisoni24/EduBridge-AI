import { z } from "zod";

export const submitQuizSchema = z.object({
  source: z.enum(["DIAGNOSTIC", "PRACTICE", "QUIZ"]),
  topicId: z.string().uuid().optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        studentAnswer: z.string().min(1),
        timeSpentSeconds: z.number().int().optional(),
      })
    )
    .min(1),
});

export const askDoubtSchema = z.object({
  questionText: z.string().min(5, "Please describe your doubt in a bit more detail."),
  topicId: z.string().uuid().optional(),
  language: z.enum(["ENGLISH", "HINDI", "GUJARATI"]).optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
});

export const generatePracticeSchema = z.object({
  topicId: z.string().uuid().optional(),
  count: z.number().int().min(1).max(10).optional(),
  language: z.enum(["ENGLISH", "HINDI", "GUJARATI"]).optional(),
});

export const createClassSchema = z.object({
  name: z.string().min(2),
  gradeLevel: z.enum(["GRADE_6", "GRADE_7", "GRADE_8", "GRADE_9", "GRADE_10", "GRADE_11", "GRADE_12"]),
  subjectName: z.string().optional(),
});
