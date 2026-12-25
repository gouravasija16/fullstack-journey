import { Router } from "express";
import { createReservation, myReservations, cancelReservation } from "../controller/reservationController.js";
import { requireLogin } from "../middleware/requireLogin.js";

const router = Router();
router.post("/", requireLogin, createReservation);
router.get("/mine", requireLogin, myReservations);
router.delete("/:id", requireLogin, cancelReservation);
export default router;