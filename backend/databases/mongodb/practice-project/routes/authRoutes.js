import { Router } from "express";
import { register, login, logout, me } from "../controller/authController.js";
import { requireLogin } from "../middleware/requireLogin.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireLogin, me);
export default router;