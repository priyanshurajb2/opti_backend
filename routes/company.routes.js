import express from "express";
import { 
    createCompany, 
    updateCompany, 
    getCompanyDashboard, 
    getCompanyFleets, 
    getCompanyEmployees,
    getCompanyVehicles
} from "../controllers/company.controller.js";
import { requireAuth, ensureSameUser } from "../middleware/authMiddleware.js";

const router = express.Router();

// CREATE COMPANY
router.post("/create", createCompany);

// UPDATE COMPANY
router.put("/update/:id", requireAuth, ensureSameUser, updateCompany);

// READ ROUTES
router.get("/dashboard/:id", requireAuth, ensureSameUser, getCompanyDashboard);
router.get("/fleets/:id", requireAuth, ensureSameUser, getCompanyFleets);
router.get("/employees/:id", requireAuth, ensureSameUser, getCompanyEmployees);
router.get("/vehicles/:id", requireAuth, ensureSameUser, getCompanyVehicles);

export default router;
