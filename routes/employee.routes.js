import express from "express";
import Employee from "./../modules/employee/employeeschema.js";

const router = express.Router();

// CREATE EMPLOYEE
router.post("/create", async (req, res) => {
  try {
    const employee = await Employee.create(req.body);

    res.status(201).json({
      success: true,
      employee
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
