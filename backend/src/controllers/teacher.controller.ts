import { Request, Response } from "express";
import { teacherService } from "../services/teacher.service";

export const teacherController = {
  async listClasses(req: Request, res: Response) {
    const classes = await teacherService.listClasses(req.user!.userId);
    res.json({ success: true, data: classes });
  },

  async createClass(req: Request, res: Response) {
    const cls = await teacherService.createClass(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: cls });
  },

  async getClassStudents(req: Request, res: Response) {
    const data = await teacherService.getClassStudents(req.user!.userId, req.params.classId);
    res.json({ success: true, data });
  },

  async getStudentDetail(req: Request, res: Response) {
    const data = await teacherService.getStudentDetail(req.user!.userId, req.params.studentUserId);
    res.json({ success: true, data });
  },

  async getRiskOverview(req: Request, res: Response) {
    const data = await teacherService.getRiskOverview(req.user!.userId);
    res.json({ success: true, data });
  },

  async recomputeRisk(req: Request, res: Response) {
    const data = await teacherService.recomputeRiskForClass(req.user!.userId, req.params.classId);
    res.json({ success: true, data });
  },

  async getMisconceptions(req: Request, res: Response) {
    const data = await teacherService.getMisconceptions(req.query.subjectId as string | undefined);
    res.json({ success: true, data });
  },
};
