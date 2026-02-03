import express from "express";
import { getTrips, getTripById } from "../controllers/trip.controller.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

// READ ROUTES
// GET /trip?fleet=ID&date=2024-01-01
router.get("/", requireAuth, getTrips);

// GET /trip/:id
router.get("/:id", requireAuth, getTripById);

export default router;
