import express from "express";
import Vehicle from "./../modules/vehicle/vehicleschema.js";

const router = express.Router();

// CREATE VEHICLE
router.post("/create", async (req, res) => {
  try {
    const vehicle = await Vehicle.create(req.body);
    res.status(201).json({
      success: true,
      vehicle
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
