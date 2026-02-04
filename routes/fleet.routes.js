import express from "express";
import mongoose from "mongoose";
import Fleet from "../modules/fleet/fleetschema.js";
import Vehicle from "../modules/vehicle/vehicleschema.js";
import Employee from "../modules/employee/employeeschema.js";
import EmployeeAttr from "../modules/attributes/empattSchema.js";
import Company from "../modules/company/companyschema.js";
import { createFleet, getFleets, getFleetVehicles, getFleetEmployees, getFleetById } from "../controllers/fleet.controller.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

// READ ROUTES
router.get("/", requireAuth, getFleets);
router.get("/:id", requireAuth, getFleetById);
router.get("/:id/vehicles", requireAuth, getFleetVehicles);
router.get("/:id/employees", requireAuth, getFleetEmployees);

// CREATE FLEET ROUTE
router.post("/create", requireAuth, createFleet);

export default router;
