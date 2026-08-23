import { prisma } from "../config/prisma";

/**
 * Deterministic, explainable mastery update.
 *
 * Mastery is a rolling weighted measure: recent performance influences the
 * score more than historical performance, but history is not discarded.
 * This keeps the calculation transparent and easy to explain to a teacher
 * or judge, rather than relying on an opaque ML model.
 */
const RECENCY_WEIGHT = 0.35; // weight given to the newest attempt's result

export const masteryService = {
  async recordAttemptAndUpdateMastery(userId: string, topicId: string, isCorrect: boolean) {
    const existing = await prisma.studentTopicMastery.findUnique({
      where: { userId_topicId: { userId, topicId } },
    });

    const attemptsCount = (existing?.attemptsCount ?? 0) + 1;
    const correctCount = (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0);
    const consecutiveWrong = isCorrect ? 0 : (existing?.consecutiveWrong ?? 0) + 1;

    const previousMastery = existing?.masteryPercent ?? 0;
    const attemptScore = isCorrect ? 100 : 0;
    const newMastery = existing
      ? previousMastery * (1 - RECENCY_WEIGHT) + attemptScore * RECENCY_WEIGHT
      : attemptScore; // first attempt sets baseline directly

    const updated = await prisma.studentTopicMastery.upsert({
      where: { userId_topicId: { userId, topicId } },
      update: {
        masteryPercent: Math.round(newMastery * 10) / 10,
        attemptsCount,
        correctCount,
        consecutiveWrong,
        lastAttemptAt: new Date(),
      },
      create: {
        userId,
        topicId,
        masteryPercent: Math.round(newMastery * 10) / 10,
        attemptsCount,
        correctCount,
        consecutiveWrong,
        lastAttemptAt: new Date(),
      },
    });

    return updated;
  },

  async getStudentMastery(userId: string) {
    return prisma.studentTopicMastery.findMany({
      where: { userId },
      include: { topic: { include: { subject: true } } },
      orderBy: { updatedAt: "desc" },
    });
  },

  /** Suggests the next best difficulty level given current mastery + streak. */
  suggestNextDifficulty(masteryPercent: number, consecutiveWrong: number): "BEGINNER" | "INTERMEDIATE" | "ADVANCED" {
    if (consecutiveWrong >= 2) return "BEGINNER";
    if (masteryPercent >= 75) return "ADVANCED";
    if (masteryPercent >= 45) return "INTERMEDIATE";
    return "BEGINNER";
  },
};
