import { Router } from "express";
import { getUploadSignature } from "../controllers/uploadController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/signature", getUploadSignature);

export default router;
