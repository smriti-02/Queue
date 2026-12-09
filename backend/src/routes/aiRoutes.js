import { Router } from "express";
import { generatePost } from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.post("/generate-post", generatePost);

export default router;
