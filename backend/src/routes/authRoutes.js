import { Router } from "express";
import { register, login, me } from "../controllers/authController.js";
import { oauthStart, oauthCallback, confirmPage, getPendingPages } from "../controllers/oauthController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, me);

// OAuth routes
router.get("/:platform/start", protect, oauthStart);
router.get("/:platform/callback", oauthCallback);
router.get("/pending-pages/:selectId", protect, getPendingPages);
router.post("/confirm-page", protect, confirmPage);

export default router;
