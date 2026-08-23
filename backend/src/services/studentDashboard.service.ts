import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

export const studentDashboardService = {
  async getDashboard(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { studentProfile: true },
    });
    if (!user || !user.studentProfile) throw AppError.notFound("Student profile not found");

    const [mastery, recentDoubts, recommendations, recentAttempts] = await Promise.all([
      prisma.studentTopicMastery.findMany({
        where: { userId },
        include: { topic: { include: { subject: true } } },
        orderBy: { masteryPercent: "asc" },
      }),
      prisma.doubt.findMany({
        where: { userId },
        include: { aiResponse: { include: { citations: true } }, topic: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.learningRecommendation.findMany({
        where: { userId, isDismissed: false },
        orderBy: { priority: "asc" },
        take: 5,
      }),
      prisma.quizAttempt.findMany({
        where: { userId },
        orderBy: { startedAt: "desc" },
        take: 10,
        include: { topic: true },
      }),
    ]);

    const overallMastery =
      mastery.length > 0 ? mastery.reduce((sum, m) => sum + m.masteryPercent, 0) / mastery.length : 0;

    const totalAttempts = await prisma.quizAttempt.count({ where: { userId } });
    const totalDoubtsAsked = await prisma.doubt.count({ where: { userId } });

    return {
      profile: user.studentProfile,
      fullName: user.fullName,
      overallMasteryPercent: Math.round(overallMastery * 10) / 10,
      topicMastery: mastery,
      recentDoubts,
      recommendations,
      recentAttempts,
      stats: {
        totalPracticeAttempts: totalAttempts,
        totalDoubtsAsked,
        topicsTracked: mastery.length,
      },
    };
  },
};
