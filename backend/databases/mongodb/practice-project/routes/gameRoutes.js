import { Router } from "express";
import { listGames, getGame, createGame, updateGame, deleteGame } from "../controller/gameController.js";
import { requireLogin, requireAdmin } from "../middleware/requireLogin.js";


const router = Router();
router.get("/", listGames);                          // public
router.get("/:id", getGame);                         // public
router.post("/", requireLogin, requireAdmin, createGame);
router.put("/:id", requireLogin, requireAdmin, updateGame);
router.delete("/:id", requireLogin, requireAdmin, deleteGame);
  // admin only
export default router;