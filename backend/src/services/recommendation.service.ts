import { prisma } from "../config/prisma";

/**
 * Deterministic recommendation generator: derives recommendations from
 * mastery data rather than a black-box model, so every recommendation has
 * a clear, explainable "reason" the student can read.
 */
export const recommendationService = {
  async refreshForStudent(userId: string) {
    const masteryRecords = await prisma.studentTopicMastery.findMany({
      where: { userId },
      include: { topic: true },
      orderBy: { masteryPercent: "asc" },
    });

    // Clear old, non-dismissed auto-generated recommendations to avoid duplication
    await prisma.learningRecommendation.deleteMany({ where: { userId, isDismissed: false } });

    const recs = [];
    let priority = 1;
    for (const m of masteryRecords.slice(0, 3)) {
      if (m.masteryPercent < 60) {
        recs.push({
          userId,
          topicName: m.topic.name,
          reason:
            m.consecutiveWrong >= 3
              ? `You've had ${m.consecutiveWrong} incorrect attempts in a row in ${m.topic.name}.`
              : `Mastery in ${m.topic.name} is ${m.masteryPercent.toFixed(0)}%, below the 60% comfort threshold.`,
          actionLabel: `Practice ${m.topic.name}`,
          actionType: "PRACTICE",
          priority: priority++,
        });
      }
    }

    if (recs.length === 0 && masteryRecords.length > 0) {
      const top = masteryRecords[masteryRecords.length - 1];
      recs.push({
        userId,
        topicName: top.topic.name,
        reason: `You're doing well overall — try an advanced challenge in ${top.topic.name} to push further.`,
        actionLabel: `Advanced practice: ${top.topic.name}`,
        actionType: "PRACTICE",
        priority: 1,
      });
    }

    if (recs.length > 0) {
      await prisma.learningRecommendation.createMany({ data: recs });
    }

    return prisma.learningRecommendation.findMany({ where: { userId, isDismissed: false }, orderBy: { priority: "asc" } });
  },

  async dismiss(userId: string, id: string) {
    return prisma.learningRecommendation.updateMany({
      where: { id, userId },
      data: { isDismissed: true },
    });
  },
};
