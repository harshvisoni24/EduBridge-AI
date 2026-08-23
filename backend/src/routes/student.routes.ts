import { Router } from "express";
import { studentController } from "../controllers/student.controller";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { submitQuizSchema, askDoubtSchema, generatePracticeSchema } from "../validation/learning.validation";

const router = Router();

router.use(authenticate, requireRole("STUDENT"));

router.get("/dashboard", studentController.getDashboard);
router.get("/mastery", studentController.getMastery);
router.get("/recommendations", studentController.getRecommendations);
router.delete("/recommendations/:id", studentController.dismissRecommendation);

router.get("/assessment/diagnostic/:subjectId", studentController.getDiagnosticQuestions);
router.post("/assessment/submit", validateBody(submitQuizSchema), studentController.submitQuiz);
router.get("/assessment/mistakes", studentController.getMistakeReview);

router.post("/doubts", validateBody(askDoubtSchema), studentController.askDoubt);
router.get("/doubts", studentController.getDoubtHistory);
router.get("/doubts/:id", studentController.getDoubtById);

router.post("/practice/generate", validateBody(generatePracticeSchema), studentController.generatePractice);

export default router;
