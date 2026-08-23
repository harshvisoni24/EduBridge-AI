import { Router } from "express";
import { adminController } from "../controllers/admin.controller";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { uploadPdf } from "../middleware/upload.middleware";

const router = Router();

router.use(authenticate, requireRole("ADMIN"));

router.get("/users", adminController.listUsers);
router.patch("/users/:id/active", adminController.setUserActive);

router.get("/documents", adminController.listDocuments);
router.post("/documents/upload", uploadPdf.single("file"), adminController.uploadDocument);
router.post("/documents/:id/ingest", adminController.ingestDocument);
router.delete("/documents/:id", adminController.deleteDocument);

export default router;
