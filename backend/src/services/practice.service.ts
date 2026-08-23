import { prisma } from "../config/prisma";
import { aiServiceClient } from "./aiServiceClient";
import { masteryService } from "./mastery.service";
import { AppError } from "../utils/AppError";
import { Language, DifficultyLevel } from "@prisma/client";

export const practiceService = {
  /**
   * Adaptive selection: prioritizes the student's weakest tracked topic
   * unless a specific topic is requested. Falls back to existing bank
   * questions first; generates new ones via Gemini when the bank is thin.
   */
  async generatePracticeSet(
    userId: string,
    payload: { topicId?: string; count?: number; language?: Language }
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { studentProfile: true } });
    if (!user) throw AppError.notFound("User not found");

    let topicId = payload.topicId;
    if (!topicId) {
      const weakest = await prisma.studentTopicMastery.findFirst({
        where: { userId },
        orderBy: { masteryPercent: "asc" },
      });
      if (weakest) topicId = weakest.topicId;
    }
    if (!topicId) {
      const anyTopic = await prisma.topic.findFirst({ orderBy: { orderIndex: "asc" } });
      if (!anyTopic) throw AppError.notFound("No topics available");
      topicId = anyTopic.id;
    }

    const topic = await prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) throw AppError.notFound("Topic not found");

    const masteryRecord = await prisma.studentTopicMastery.findUnique({
      where: { userId_topicId: { userId, topicId } },
    });

    const difficulty = masteryService.suggestNextDifficulty(
      masteryRecord?.masteryPercent ?? 0,
      masteryRecord?.consecutiveWrong ?? 0
    );

    const count = payload.count ?? 5;
    const language = payload.language ?? user.studentProfile?.preferredLanguage ?? "ENGLISH";

    // Prefer existing bank questions at the right difficulty first
    const bankQuestions = await prisma.question.findMany({
      where: { topicId, difficulty },
      take: count,
    });

    let questions = bankQuestions;

    if (bankQuestions.length < count) {
      const remaining = count - bankQuestions.length;
      const aiResult = await aiServiceClient.generatePractice({
        topic_name: topic.name,
        difficulty,
        count: remaining,
        language,
        concept_focus: topic.description ?? null,
      });

      const newQuestions = await Promise.all(
        aiResult.questions.map((q) =>
          prisma.question.create({
            data: {
              topicId: topic.id,
              type: (q.type as any) ?? "MULTIPLE_CHOICE",
              difficulty: (q.difficulty as any) ?? difficulty,
              text: q.text,
              options: q.options ?? undefined,
              correctAnswer: q.correct_answer,
              explanation: q.explanation,
              conceptTested: q.concept_tested,
              isAiGenerated: true,
              generatedForUserId: userId,
            },
          })
        )
      );

      questions = [...bankQuestions, ...newQuestions];
    }

    // Strip correct answers/explanations before returning to client
    return {
      topic,
      difficulty,
      questions: questions.map((q) => ({
        id: q.id,
        topicId: q.topicId,
        type: q.type,
        difficulty: q.difficulty,
        text: q.text,
        options: q.options,
      })),
    };
  },
};
