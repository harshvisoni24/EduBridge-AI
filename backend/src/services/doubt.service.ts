import { prisma } from "../config/prisma";
import { aiServiceClient } from "./aiServiceClient";
import { AppError } from "../utils/AppError";
import { Language, DifficultyLevel } from "@prisma/client";

export const doubtService = {
  async askDoubt(
    userId: string,
    payload: {
      questionText: string;
      topicId?: string;
      language?: Language;
      difficulty?: DifficultyLevel;
    }
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { studentProfile: true },
    });
    if (!user) throw AppError.notFound("User not found");

    const language = payload.language ?? user.studentProfile?.preferredLanguage ?? "ENGLISH";
    const difficulty = payload.difficulty ?? user.studentProfile?.preferredDifficulty ?? "INTERMEDIATE";

    let topic = null;
    if (payload.topicId) {
      topic = await prisma.topic.findUnique({ where: { id: payload.topicId } });
    }

    // Gather student context: topic mastery map + recent mistakes for grounding
    const masteryRecords = await prisma.studentTopicMastery.findMany({
      where: { userId },
      include: { topic: true },
    });
    const masteryMap: Record<string, number> = {};
    for (const m of masteryRecords) masteryMap[m.topic.name] = m.masteryPercent;

    const recentMistakes = await prisma.quizAnswer.findMany({
      where: { attempt: { userId }, isCorrect: false },
      include: { question: { include: { topic: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    const mistakeSummaries = recentMistakes.map(
      (m) => `${m.question.topic.name}: answered "${m.studentAnswer}" incorrectly for "${m.question.text}"`
    );

    // Create the doubt record first
    const doubt = await prisma.doubt.create({
      data: {
        userId,
        topicId: topic?.id,
        questionText: payload.questionText,
        language,
        requestedDifficulty: difficulty,
        status: "OPEN",
      },
    });

    // Call the AI service for the grounded RAG explanation
    const aiResult = await aiServiceClient.askDoubt({
      question_text: payload.questionText,
      topic_id: topic?.id ?? null,
      topic_name: topic?.name ?? null,
      language,
      difficulty,
      student_level: user.studentProfile?.educationalLevel ?? "GRADE_8",
      student_mastery: masteryMap,
      recent_mistakes: mistakeSummaries,
    });

    const aiResponse = await prisma.aiResponse.create({
      data: {
        doubtId: doubt.id,
        explanationText: aiResult.explanation_text,
        hadSufficientContext: aiResult.had_sufficient_context,
        modelUsed: aiResult.model_used,
        language,
        difficulty,
        citations: {
          create: aiResult.citations.map((c) => ({
            chunkId: c.chunk_id ?? undefined,
            sourceTitle: c.source_title,
            authorOrg: c.author_org ?? undefined,
            pageNumber: c.page_number ?? undefined,
            sourceUrl: c.source_url ?? undefined,
            snippet: c.snippet ?? undefined,
          })),
        },
      },
      include: { citations: true },
    });

    await prisma.doubt.update({
      where: { id: doubt.id },
      data: { status: aiResult.had_sufficient_context ? "ANSWERED" : "NEEDS_REVIEW" },
    });

    return { doubt, aiResponse };
  },

  async getDoubtHistory(userId: string) {
    return prisma.doubt.findMany({
      where: { userId },
      include: { aiResponse: { include: { citations: true } }, topic: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async getDoubtById(userId: string, doubtId: string) {
    const doubt = await prisma.doubt.findFirst({
      where: { id: doubtId, userId },
      include: { aiResponse: { include: { citations: true } }, topic: true },
    });
    if (!doubt) throw AppError.notFound("Doubt not found");
    return doubt;
  },
};
