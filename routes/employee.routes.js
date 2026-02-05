import express from "express";
import { 
    createEmployee, 
    updateEmployee, 
    createEmployeeAttributes,
    getEmployeeProfile,
    getEmployeeRideDetails,
    getEmployeeFleets,
    getEmployeeFleetsByDay
} from "../controllers/employee.controller.js";
import { requireAuth, ensureSameUser } from "../middleware/authMiddleware.js";

const router = express.Router();

// WRITE ROUTES
router.post("/create", requireAuth, createEmployee);
router.post("/attributes", requireAuth, createEmployeeAttributes);
router.post("/update/:id", requireAuth, ensureSameUser, updateEmployee);

// READ ROUTES
router.get("/profile/:id", requireAuth, ensureSameUser, getEmployeeProfile);
router.get("/ride/:id", requireAuth, ensureSameUser, getEmployeeRideDetails);
router.get("/fleets/:id", requireAuth, ensureSameUser, getEmployeeFleets);
router.get("/fleets/:id/filter", requireAuth, ensureSameUser, getEmployeeFleetsByDay);

export default router;
