import { Request, Response } from "express";
import { adminService } from "../services/admin.service";
import { AppError } from "../utils/AppError";

export const adminController = {
  async listUsers(req: Request, res: Response) {
    const role = req.query.role as "STUDENT" | "TEACHER" | "ADMIN" | undefined;
    const users = await adminService.listUsers(role);
    res.json({ success: true, data: users });
  },

  async setUserActive(req: Request, res: Response) {
    const user = await adminService.setUserActive(req.params.id, req.body.isActive);
    res.json({ success: true, data: user });
  },

  async listDocuments(_req: Request, res: Response) {
    const docs = await adminService.listDocuments();
    res.json({ success: true, data: docs });
  },

  async uploadDocument(req: Request, res: Response) {
    if (!req.file) throw AppError.badRequest("No file uploaded");
    const { title, authorOrg, sourceUrl, subjectId, license } = req.body;
    if (!title) throw AppError.badRequest("Document title is required");

    const doc = await adminService.createDocumentRecord({
      title,
      authorOrg,
      sourceUrl,
      subjectId,
      license,
      originalFilename: req.file.originalname,
      storagePath: req.file.path,
      uploadedById: req.user!.userId,
    });
    res.status(201).json({ success: true, data: doc });
  },

  async ingestDocument(req: Request, res: Response) {
    const doc = await adminService.ingestDocument(req.params.id, req.body.defaultTopicId);
    res.json({ success: true, data: doc });
  },

  async deleteDocument(req: Request, res: Response) {
    await adminService.deleteDocument(req.params.id);
    res.status(204).send();
  },
};
