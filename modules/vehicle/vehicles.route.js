import express from "express";
import { fetchAllVehicles, fetchVehicleById } from "./vehicles.controller.js";
const router = express.Router();
const app = express();

router.get("/", fetchAllVehicles);
router.get("/:id", fetchVehicleById);

export default router;