import Fleet from "../modules/fleet/fleetschema.js";
import Vehicle from "../modules/vehicle/vehicleschema.js";
import EmployeeAttr from "../modules/attributes/empattSchema.js";

// Get all vehicles in a specific fleet
const getFleetVehicles = async (req, res) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const vehicles = await Vehicle.find({ fleet: id })
            .skip(skip)
            .limit(limit);
            
        const total = await Vehicle.countDocuments({ fleet: id });

        res.json({ 
            success: true, 
            count: vehicles.length, 
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            vehicles 
        });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
};

// Get all employees assigned to a specific fleet
const getFleetEmployees = async (req, res) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // Fetch fleet attributes and populate basic employee info
        const attributes = await EmployeeAttr.find({ fleet: id })
            .skip(skip)
            .limit(limit)
            .populate('employee', '-password')
            .populate('assignedVehicle');
        
        const total = await EmployeeAttr.countDocuments({ fleet: id });

        // Transform result to merge employee details with their fleet-specific preferences
        const employees = attributes
            .map(attr => {
                if(!attr.employee) return null;
                return {
                   ...attr.employee.toObject(),
                   assignedVehicle: attr.assignedVehicle || null,
                   ridePreferences: {
                       pickupLocation: attr.pickupLocation,
                       timeWindow: attr.timeWindow,
                       priority: attr.priority
                   }
                };
            })
            .filter(e => e !== null);
        
        res.json({ 
            success: true, 
            count: employees.length, 
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            employees 
        });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
};

// Get details of a single fleet
const getFleetById = async (req, res) => {
    try {
        const { id } = req.params;
        const fleet = await Fleet.findById(id).populate('company', 'name');
        
        if(!fleet) {
            return res.status(404).json({ success: false, message: "Fleet not found" });
        }

        res.json({ success: true, fleet });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
}

export { getFleetVehicles, getFleetEmployees, getFleetById };