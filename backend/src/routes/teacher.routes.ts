import { Router } from "express";
import { teacherController } from "../controllers/teacher.controller";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { createClassSchema } from "../validation/learning.validation";

const router = Router();

router.use(authenticate, requireRole("TEACHER"));

router.get("/classes", teacherController.listClasses);
router.post("/classes", validateBody(createClassSchema), teacherController.createClass);
router.get("/classes/:classId/students", teacherController.getClassStudents);
router.post("/classes/:classId/recompute-risk", teacherController.recomputeRisk);

router.get("/students/:studentUserId", teacherController.getStudentDetail);
router.get("/insights/risk-overview", teacherController.getRiskOverview);
router.get("/insights/misconceptions", teacherController.getMisconceptions);

export default router;
