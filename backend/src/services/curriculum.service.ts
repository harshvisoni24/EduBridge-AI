import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

export const curriculumService = {
  async listSubjects() {
    return prisma.subject.findMany({
      include: { topics: { orderBy: { orderIndex: "asc" } } },
      orderBy: { name: "asc" },
    });
  },

  async getSubject(id: string) {
    const subject = await prisma.subject.findUnique({
      where: { id },
      include: { topics: { orderBy: { orderIndex: "asc" } } },
    });
    if (!subject) throw AppError.notFound("Subject not found");
    return subject;
  },

  async createSubject(data: { name: string; slug: string; description?: string; iconName?: string; colorHex?: string }) {
    return prisma.subject.create({ data });
  },

  async updateSubject(id: string, data: Partial<{ name: string; description: string; iconName: string; colorHex: string }>) {
    return prisma.subject.update({ where: { id }, data });
  },

  async deleteSubject(id: string) {
    return prisma.subject.delete({ where: { id } });
  },

  async listTopics(subjectId?: string) {
    return prisma.topic.findMany({
      where: subjectId ? { subjectId } : undefined,
      include: { subject: true, prerequisiteTopic: true },
      orderBy: { orderIndex: "asc" },
    });
  },

  async createTopic(data: {
    subjectId: string;
    name: string;
    slug: string;
    description?: string;
    orderIndex?: number;
    difficultyBase?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    prerequisiteTopicId?: string;
  }) {
    return prisma.topic.create({ data });
  },

  async updateTopic(id: string, data: Partial<{ name: string; description: string; orderIndex: number; difficultyBase: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"; prerequisiteTopicId: string | null }>) {
    return prisma.topic.update({ where: { id }, data });
  },

  async deleteTopic(id: string) {
    return prisma.topic.delete({ where: { id } });
  },
};
