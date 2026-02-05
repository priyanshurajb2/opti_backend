import express from "express";
import { fetchAllVehicles, fetchVehicleById, createVehicle, updateVehicle } from "../controllers/vehicle.controller.js";

const router = express.Router();

// GET all vehicles
router.get("/", fetchAllVehicles);

// GET vehicle by ID
router.get("/:id", fetchVehicleById);

// CREATE VEHICLE
router.post("/create", createVehicle);

// UPDATE VEHICLE
router.put("/update/:id", updateVehicle);

export default router;
