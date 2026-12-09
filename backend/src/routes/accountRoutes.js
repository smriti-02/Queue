import { Router } from "express";
import { getAccounts, connectAccount, disconnectAccount } from "../controllers/accountController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/", getAccounts);
router.post("/connect", connectAccount);
router.delete("/:id", disconnectAccount);

export default router;
