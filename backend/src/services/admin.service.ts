import { prisma } from "../config/prisma";
import { aiServiceClient } from "./aiServiceClient";
import { AppError } from "../utils/AppError";
import { logger } from "../config/logger";
import path from "path";
import fs from "fs";

export const adminService = {
  async listUsers(role?: "STUDENT" | "TEACHER" | "ADMIN") {
    return prisma.user.findMany({
      where: role ? { role } : undefined,
      include: { studentProfile: true, teacherProfile: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async setUserActive(userId: string, isActive: boolean) {
    return prisma.user.update({ where: { id: userId }, data: { isActive } });
  },

  async listDocuments() {
    return prisma.educationalDocument.findMany({
      include: { subject: true, uploadedBy: true, _count: { select: { chunks: true } } },
      orderBy: { createdAt: "desc" },
    });
  },

  async createDocumentRecord(data: {
    title: string;
    authorOrg?: string;
    sourceUrl?: string;
    subjectId?: string;
    license?: string;
    originalFilename?: string;
    storagePath?: string;
    uploadedById: string;
  }) {
    return prisma.educationalDocument.create({
      data: { ...data, status: "PENDING" },
    });
  },

  async ingestDocument(documentId: string, defaultTopicId?: string) {
    const doc = await prisma.educationalDocument.findUnique({ where: { id: documentId } });
    if (!doc) throw AppError.notFound("Document not found");
    if (!doc.storagePath) throw AppError.badRequest("Document has no uploaded file to ingest");

    await prisma.educationalDocument.update({ where: { id: documentId }, data: { status: "PROCESSING" } });

    try {
      const result = await aiServiceClient.ingestDocument({
        document_id: documentId,
        file_path: doc.storagePath,
        subject_name: undefined,
        default_topic_id: defaultTopicId ?? null,
      });

      const updated = await prisma.educationalDocument.update({
        where: { id: documentId },
        data: {
          status: "READY",
          chunkCount: result.chunk_count,
          pageCount: result.page_count,
          ingestErrorMessage: null,
        },
      });
      return updated;
    } catch (err: any) {
      logger.error(`Ingestion failed for document ${documentId}`, err.message);
      await prisma.educationalDocument.update({
        where: { id: documentId },
        data: { status: "FAILED", ingestErrorMessage: err.message ?? "Unknown ingestion error" },
      });
      throw err;
    }
  },

  async deleteDocument(documentId: string) {
    const doc = await prisma.educationalDocument.findUnique({ where: { id: documentId } });
    if (!doc) throw AppError.notFound("Document not found");
    if (doc.storagePath && fs.existsSync(doc.storagePath)) {
      fs.unlinkSync(doc.storagePath);
    }
    return prisma.educationalDocument.delete({ where: { id: documentId } });
  },
};
