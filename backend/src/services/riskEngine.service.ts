import { prisma } from "../config/prisma";
import { RiskLevel } from "@prisma/client";

/**
 * Transparent, deterministic student-risk engine.
 *
 * Risk is computed from explainable signals rather than an opaque model,
 * so teachers can see exactly *why* a student is flagged. Each signal adds
 * points to a 0-100 risk score; the accompanying human-readable reasons are
 * stored alongside the score.
 *
 * Signals used:
 *  - Low average quiz/practice accuracy
 *  - Low mastery in the weakest tracked topic
 *  - Consecutive incorrect attempts (repeated failure signal)
 *  - Inactivity (no attempts in the last N days)
 *  - Low mastery in a prerequisite topic for a currently-studied topic
 */
const INACTIVITY_DAYS_THRESHOLD = 5;

export const riskEngineService = {
  async computeForStudent(userId: string) {
    const masteryRecords = await prisma.studentTopicMastery.findMany({
      where: { userId },
      include: { topic: true },
    });

    const attempts = await prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { startedAt: "desc" },
      take: 20,
    });

    let riskScore = 0;
    const reasons: string[] = [];

    // Signal 1: average score across recent attempts
    const averageScore =
      attempts.length > 0 ? attempts.reduce((sum, a) => sum + a.scorePercent, 0) / attempts.length : null;

    if (averageScore !== null) {
      if (averageScore < 50) {
        riskScore += 35;
        reasons.push(`Average quiz score is ${averageScore.toFixed(0)}%, below the 50% risk threshold.`);
      } else if (averageScore < 65) {
        riskScore += 15;
        reasons.push(`Average quiz score is ${averageScore.toFixed(0)}%, moderately below target.`);
      }
    }

    // Signal 2: weakest topic mastery
    let weakestTopic: { name: string; masteryPercent: number } | null = null;
    for (const m of masteryRecords) {
      if (!weakestTopic || m.masteryPercent < weakestTopic.masteryPercent) {
        weakestTopic = { name: m.topic.name, masteryPercent: m.masteryPercent };
      }
    }
    if (weakestTopic) {
      if (weakestTopic.masteryPercent < 40) {
        riskScore += 30;
        reasons.push(`${weakestTopic.name} mastery is ${weakestTopic.masteryPercent.toFixed(0)}%, the lowest among tracked topics.`);
      } else if (weakestTopic.masteryPercent < 55) {
        riskScore += 12;
        reasons.push(`${weakestTopic.name} mastery is ${weakestTopic.masteryPercent.toFixed(0)}%, below the 55% comfort threshold.`);
      }
    }

    // Signal 3: consecutive wrong attempts
    const maxConsecutiveWrong = masteryRecords.reduce((max, m) => Math.max(max, m.consecutiveWrong), 0);
    if (maxConsecutiveWrong >= 4) {
      riskScore += 25;
      reasons.push(`${maxConsecutiveWrong} consecutive incorrect attempts recorded in ${
        masteryRecords.find((m) => m.consecutiveWrong === maxConsecutiveWrong)?.topic.name ?? "a topic"
      }.`);
    } else if (maxConsecutiveWrong >= 2) {
      riskScore += 10;
      reasons.push(`${maxConsecutiveWrong} consecutive incorrect attempts recorded, an early warning sign.`);
    }

    // Signal 4: inactivity
    const mostRecentActivity = masteryRecords.reduce<Date | null>((latest, m) => {
      if (!m.lastAttemptAt) return latest;
      if (!latest || m.lastAttemptAt > latest) return m.lastAttemptAt;
      return latest;
    }, null);
    if (mostRecentActivity) {
      const daysSince = (Date.now() - mostRecentActivity.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince > INACTIVITY_DAYS_THRESHOLD) {
        riskScore += 15;
        reasons.push(`No practice activity in the last ${Math.floor(daysSince)} days, indicating disengagement.`);
      }
    }

    // Signal 5: prerequisite chain weakness
    for (const m of masteryRecords) {
      if (m.topic.prerequisiteTopicId) {
        const prereq = masteryRecords.find((p) => p.topicId === m.topic.prerequisiteTopicId);
        if (prereq && prereq.masteryPercent < 50 && m.masteryPercent < 60) {
          riskScore += 10;
          reasons.push(
            `${prereq.topic.name} (a prerequisite for ${m.topic.name}) is below target at ${prereq.masteryPercent.toFixed(0)}%.`
          );
          break; // avoid double-counting many chained topics
        }
      }
    }

    riskScore = Math.min(100, riskScore);

    let riskLevel: RiskLevel = "LOW";
    if (riskScore >= 65) riskLevel = "HIGH";
    else if (riskScore >= 35) riskLevel = "MEDIUM";

    if (reasons.length === 0) {
      reasons.push("No risk signals detected. Performance and engagement are within healthy ranges.");
    }

    const record = await prisma.studentRiskScore.create({
      data: {
        userId,
        riskLevel,
        riskScore,
        reasons,
        averageScore,
        weakestTopic: weakestTopic?.name,
      },
    });

    return record;
  },

  async getLatestForStudent(userId: string) {
    return prisma.studentRiskScore.findFirst({
      where: { userId },
      orderBy: { computedAt: "desc" },
    });
  },

  async getLatestForClass(studentUserIds: string[]) {
    const results = await Promise.all(
      studentUserIds.map(async (id) => {
        const latest = await prisma.studentRiskScore.findFirst({
          where: { userId: id },
          orderBy: { computedAt: "desc" },
        });
        return { userId: id, riskScore: latest };
      })
    );
    return results;
  },
};
