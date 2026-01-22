import express from "express";
import Company from "./../modules/company/companyschema.js";

const router = express.Router();

// CREATE COMPANY
router.post("/create", async (req, res) => {
  try {
    const { name, location, vehicles } = req.body;

    const company = await Company.create({
      name,
      location,
      vehicles
    });

    res.status(201).json({
      success: true,
      company
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
