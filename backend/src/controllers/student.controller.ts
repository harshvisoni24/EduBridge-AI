import { Request, Response } from "express";
import { studentDashboardService } from "../services/studentDashboard.service";
import { assessmentService } from "../services/assessment.service";
import { doubtService } from "../services/doubt.service";
import { practiceService } from "../services/practice.service";
import { recommendationService } from "../services/recommendation.service";
import { riskEngineService } from "../services/riskEngine.service";

export const studentController = {
  async getDashboard(req: Request, res: Response) {
    const data = await studentDashboardService.getDashboard(req.user!.userId);
    res.json({ success: true, data });
  },

  async getDiagnosticQuestions(req: Request, res: Response) {
    const questions = await assessmentService.getDiagnosticQuestions(req.params.subjectId);
    res.json({ success: true, data: questions });
  },

  async submitQuiz(req: Request, res: Response) {
    const result = await assessmentService.submitQuiz(req.user!.userId, req.body);
    // Refresh recommendations and risk score after new performance data
    await recommendationService.refreshForStudent(req.user!.userId);
    await riskEngineService.computeForStudent(req.user!.userId);
    res.status(201).json({ success: true, data: result });
  },

  async getMistakeReview(req: Request, res: Response) {
    const mistakes = await assessmentService.getMistakeReview(req.user!.userId);
    res.json({ success: true, data: mistakes });
  },

  async askDoubt(req: Request, res: Response) {
    const result = await doubtService.askDoubt(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: result });
  },

  async getDoubtHistory(req: Request, res: Response) {
    const doubts = await doubtService.getDoubtHistory(req.user!.userId);
    res.json({ success: true, data: doubts });
  },

  async getDoubtById(req: Request, res: Response) {
    const doubt = await doubtService.getDoubtById(req.user!.userId, req.params.id);
    res.json({ success: true, data: doubt });
  },

  async generatePractice(req: Request, res: Response) {
    const result = await practiceService.generatePracticeSet(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: result });
  },

  async getMastery(req: Request, res: Response) {
    const { masteryService } = await import("../services/mastery.service");
    const mastery = await masteryService.getStudentMastery(req.user!.userId);
    res.json({ success: true, data: mastery });
  },

  async getRecommendations(req: Request, res: Response) {
    const recs = await recommendationService.refreshForStudent(req.user!.userId);
    res.json({ success: true, data: recs });
  },

  async dismissRecommendation(req: Request, res: Response) {
    await recommendationService.dismiss(req.user!.userId, req.params.id);
    res.status(204).send();
  },
};
