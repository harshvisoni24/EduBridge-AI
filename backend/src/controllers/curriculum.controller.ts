import { Request, Response } from "express";
import { curriculumService } from "../services/curriculum.service";

export const curriculumController = {
  async listSubjects(_req: Request, res: Response) {
    const subjects = await curriculumService.listSubjects();
    res.json({ success: true, data: subjects });
  },

  async getSubject(req: Request, res: Response) {
    const subject = await curriculumService.getSubject(req.params.id);
    res.json({ success: true, data: subject });
  },

  async createSubject(req: Request, res: Response) {
    const subject = await curriculumService.createSubject(req.body);
    res.status(201).json({ success: true, data: subject });
  },

  async updateSubject(req: Request, res: Response) {
    const subject = await curriculumService.updateSubject(req.params.id, req.body);
    res.json({ success: true, data: subject });
  },

  async deleteSubject(req: Request, res: Response) {
    await curriculumService.deleteSubject(req.params.id);
    res.status(204).send();
  },

  async listTopics(req: Request, res: Response) {
    const subjectId = req.query.subjectId as string | undefined;
    const topics = await curriculumService.listTopics(subjectId);
    res.json({ success: true, data: topics });
  },

  async createTopic(req: Request, res: Response) {
    const topic = await curriculumService.createTopic(req.body);
    res.status(201).json({ success: true, data: topic });
  },

  async updateTopic(req: Request, res: Response) {
    const topic = await curriculumService.updateTopic(req.params.id, req.body);
    res.json({ success: true, data: topic });
  },

  async deleteTopic(req: Request, res: Response) {
    await curriculumService.deleteTopic(req.params.id);
    res.status(204).send();
  },
};
