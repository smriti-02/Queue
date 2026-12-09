import { Router } from "express";
import { getPosts, createPost, updatePost, deletePost, publishNow } from "../controllers/postController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/", getPosts);
router.post("/", createPost);
router.put("/:id", updatePost);
router.delete("/:id", deletePost);
router.post("/:id/publish-now", publishNow);

export default router;
