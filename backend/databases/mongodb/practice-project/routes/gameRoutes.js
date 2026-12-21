import { Router } from "express";
import { listGames, getGame } from "../controller/gameController.js";

const router = Router();
router.get("/", listGames);        // GET /api/games
router.get("/:id", getGame);       // GET /api/games/:id
export default router;