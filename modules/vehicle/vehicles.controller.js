import mongoose from "mongoose";
import vehicleschema from "./vehicleschema.js";
import companyschema from "../company/companyschema.js";

const fetchAllVehicles = async (req, res) => {
    try {
        const company_id = req.query.company_id;

        if (!mongoose.Types.ObjectId.isValid(company_id)) {
            return res.status(400).json({ message: "Invalid company ID format" });
        }

        const companyData = await companyschema.findById(company_id).populate("vehicles");
        
        if (!companyData || !companyData.vehicles || companyData.vehicles.length === 0) {
            return res.status(404).json({ message: "No vehicles found for the given company ID" });
        }

        const vehiclesRes = companyData.vehicles;

        // Calculate Metrics

        // Total Vehicles, seating capacity, cost per km
        const totalVehicles = vehiclesRes.length;
        const totalSeatingCapacity = vehiclesRes.reduce((acc, vehicle) => acc + vehicle.seatingCapacity, 0);
        const totalCostPerKm = vehiclesRes.reduce((acc, vehicle) => acc + vehicle.costPerKm, 0);


        // Distribution by fuel type and vehicle mode
        const fuelTypeDistribution = vehiclesRes.reduce((acc, vehicle) => {
            acc[vehicle.fuelType] = (acc[vehicle.fuelType] || 0) + 1;
            return acc;
        }, {});

        const vehicleModeDistribution = vehiclesRes.reduce((acc, vehicle) => {
            acc[vehicle.vehicleMode] = (acc[vehicle.vehicleMode] || 0) + 1;
            return acc;
        }, {});


        // Average performance metrics
        const averageMileage = vehiclesRes.reduce((acc, vehicle) => acc + (vehicle.performance.averageMileage || 0), 0) / totalVehicles;

        const averageSpeed = vehiclesRes.reduce((acc, vehicle) => acc + (vehicle.performance.averageSpeed || 0), 0) / totalVehicles;

        const averageVehicleAge = vehiclesRes.reduce((acc, vehicle) => acc + (vehicle.performance.vehicleAge || 0), 0) / totalVehicles;


        // Compile all metrics
        const metrics = {
            totalVehicles,
            averageSeatingCapacity: totalSeatingCapacity / totalVehicles,
            averageCostPerKm: totalCostPerKm / totalVehicles,
            totalSeatingCapacity,
            fuelTypeDistribution,
            vehicleModeDistribution,
            averageMileage,
            averageSpeed,
            averageVehicleAge
        };

        res.json({ metrics, vehicles: vehiclesRes });
    } catch (error) {
        res.status(500).json({ message: "Error fetching vehicles", error });
    }
}
const fetchVehicleById = async (req, res) => {
    try {
        const vehicle = await vehicleschema.findById(req.params.id);
        if (!vehicle) {
            return res.status(404).json({ message: "Vehicle not found" });
        }
        res.json(vehicle);
    } catch (error) {
        res.status(500).json({ message: "Error fetching vehicle", error });
    }
}

export { fetchAllVehicles, fetchVehicleById };