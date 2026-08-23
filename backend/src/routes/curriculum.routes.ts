import { Router } from "express";
import { curriculumController } from "../controllers/curriculum.controller";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import {
  createSubjectSchema,
  updateSubjectSchema,
  createTopicSchema,
  updateTopicSchema,
} from "../validation/curriculum.validation";

const router = Router();

router.use(authenticate);

// Subjects — readable by everyone authenticated; writable by ADMIN only
router.get("/subjects", curriculumController.listSubjects);
router.get("/subjects/:id", curriculumController.getSubject);
router.post("/subjects", requireRole("ADMIN"), validateBody(createSubjectSchema), curriculumController.createSubject);
router.patch("/subjects/:id", requireRole("ADMIN"), validateBody(updateSubjectSchema), curriculumController.updateSubject);
router.delete("/subjects/:id", requireRole("ADMIN"), curriculumController.deleteSubject);

// Topics
router.get("/topics", curriculumController.listTopics);
router.post("/topics", requireRole("ADMIN"), validateBody(createTopicSchema), curriculumController.createTopic);
router.patch("/topics/:id", requireRole("ADMIN"), validateBody(updateTopicSchema), curriculumController.updateTopic);
router.delete("/topics/:id", requireRole("ADMIN"), curriculumController.deleteTopic);

export default router;
