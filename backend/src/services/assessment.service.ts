import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { masteryService } from "./mastery.service";
import { AttemptSource } from "@prisma/client";

export const assessmentService = {
  /** Returns a diagnostic question set spanning multiple topics for a subject. */
  async getDiagnosticQuestions(subjectId: string) {
    const topics = await prisma.topic.findMany({ where: { subjectId }, orderBy: { orderIndex: "asc" } });
    if (topics.length === 0) throw AppError.notFound("No topics found for this subject");

    const questions = await prisma.question.findMany({
      where: { topicId: { in: topics.map((t) => t.id) }, isDiagnostic: true },
      include: { topic: true },
    });

    // Strip correct answers before sending to client
    return questions.map((q) => ({
      id: q.id,
      topicId: q.topicId,
      topicName: q.topic.name,
      type: q.type,
      difficulty: q.difficulty,
      text: q.text,
      options: q.options,
    }));
  },

  async submitQuiz(
    userId: string,
    payload: {
      source: AttemptSource;
      topicId?: string;
      answers: { questionId: string; studentAnswer: string; timeSpentSeconds?: number }[];
    }
  ) {
    if (payload.answers.length === 0) throw AppError.badRequest("At least one answer is required");

    const questionIds = payload.answers.map((a) => a.questionId);
    const questions = await prisma.question.findMany({ where: { id: { in: questionIds } } });
    const questionMap = new Map(questions.map((q) => [q.id, q]));

    let correctCount = 0;
    const gradedAnswers = payload.answers.map((a) => {
      const question = questionMap.get(a.questionId);
      if (!question) throw AppError.notFound(`Question ${a.questionId} not found`);
      const isCorrect = normalizeAnswer(a.studentAnswer) === normalizeAnswer(question.correctAnswer);
      if (isCorrect) correctCount++;
      return { ...a, isCorrect, question };
    });

    const totalQuestions = payload.answers.length;
    const scorePercent = Math.round((correctCount / totalQuestions) * 1000) / 10;

    const attempt = await prisma.quizAttempt.create({
      data: {
        userId,
        source: payload.source,
        topicId: payload.topicId,
        totalQuestions,
        correctCount,
        scorePercent,
        completedAt: new Date(),
        answers: {
          create: gradedAnswers.map((a) => ({
            questionId: a.questionId,
            studentAnswer: a.studentAnswer,
            isCorrect: a.isCorrect,
            timeSpentSeconds: a.timeSpentSeconds,
          })),
        },
      },
      include: { answers: { include: { question: true } } },
    });

    // Update per-topic mastery for every distinct topic represented
    const topicGroups = new Map<string, { correct: number; total: number }>();
    for (const a of gradedAnswers) {
      const tId = a.question.topicId;
      const g = topicGroups.get(tId) ?? { correct: 0, total: 0 };
      g.total++;
      if (a.isCorrect) g.correct++;
      topicGroups.set(tId, g);
    }

    const masteryUpdates = [];
    for (const [topicId, group] of topicGroups) {
      // Update mastery once per correct/incorrect answer to preserve the
      // recency-weighted, per-attempt calculation semantics.
      const topicAnswers = gradedAnswers.filter((a) => a.question.topicId === topicId);
      let latestUpdate;
      for (const ans of topicAnswers) {
        latestUpdate = await masteryService.recordAttemptAndUpdateMastery(userId, topicId, ans.isCorrect);
      }
      masteryUpdates.push(latestUpdate);
    }

    return { attempt, correctCount, totalQuestions, scorePercent, masteryUpdates };
  },

  async getMistakeReview(userId: string) {
    const wrongAnswers = await prisma.quizAnswer.findMany({
      where: { attempt: { userId }, isCorrect: false },
      include: { question: { include: { topic: true } }, attempt: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    });
    return wrongAnswers;
  },
};

function normalizeAnswer(s: string): string {
  return s.trim().toLowerCase();
}
