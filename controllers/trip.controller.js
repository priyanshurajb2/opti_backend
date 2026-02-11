import Trip from "../modules/trip/tripschema.js";
import Fleet from "../modules/fleet/fleetschema.js";
import Vehicle from "../modules/vehicle/vehicleschema.js";
import Employee from "../modules/employee/employeeschema.js";

// Helper to convert minutes from midnight to HH:MM format
const minutesToTime = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

// Internal function to process trip creation
export const processCreateTrips = async (fleetId, date, optimizerResult) => {
    if (!fleetId || !optimizerResult || !optimizerResult.vehicles) {
        throw new Error("Fleet ID and Optimizer Result are required");
    }

    const fleet = await Fleet.findById(fleetId);
    if (!fleet) {
        throw new Error("Fleet not found");
    }

    // Get all vehicles/employees to map IDs
    const vehicles = await Vehicle.find({ fleet: fleetId });
    const vehicleMap = new Map(vehicles.map(v => [v.vehicleId, v._id]));

    const employees = await Employee.find({ company: fleet.company });
    const employeeMap = new Map(employees.map(e => [e.employeeId, e._id]));

    // Parse Coordinates from GeoJSON
    const pickupCoords = new Map();
    const dropCoords = new Map();  

    if (optimizerResult.mapbox_geojson && optimizerResult.mapbox_geojson.features) {
        optimizerResult.mapbox_geojson.features.forEach(feature => {
            const props = feature.properties;
            if (!props || !feature.geometry || !feature.geometry.coordinates) return;

            if (props.type === "pickup" && props.vehicle && props.employee) {
                pickupCoords.set(`${props.vehicle}_${props.employee}`, feature.geometry.coordinates);
            } else if (props.type === "office_drop" && props.vehicle) {
                    dropCoords.set(`${props.vehicle}`, feature.geometry.coordinates);
            }
        });
    }

    // Group assignments by vehicle AND trip number
    const tripAssignments = {};
    
    optimizerResult.vehicles.forEach(assign => {
        const key = `${assign.vehicle}_${assign.trip}`;
        if (!tripAssignments[key]) {
            tripAssignments[key] = {
                vehicleId: assign.vehicle,
                assignments: []
            };
        }
        tripAssignments[key].assignments.push(assign);
    });

    const tripsToCreate = [];
    const tripDate = date ? new Date(date) : new Date();

    // Build Trips
    for (const group of Object.values(tripAssignments)) {
        const { vehicleId, assignments } = group;
        const vehicleObjectId = vehicleMap.get(vehicleId);
        
        if (!vehicleObjectId) {
                console.warn(`Vehicle ${vehicleId} not found in DB. Skipping.`);
                continue;
        }

        // Create stops for this specific trip
        let allStops = [];
        let maxDropMin = 0;
        let vehicleUserIdInfo = null;

        assignments.forEach(assign => {
            const empObjectId = employeeMap.get(assign.employee_id);
            if (!empObjectId) {
                console.warn(`Employee ${assign.employee_id} not found in DB. Skipping stop.`);
                return;
            }

            // Pickup Stop
            const pCoords = pickupCoords.get(`${vehicleId}_${assign.employee_id}`) || [0, 0];
            allStops.push({
                stopType: "pickup",
                employee: empObjectId,
                location: {
                    type: "Point",
                    coordinates: pCoords
                },
                plannedTime: minutesToTime(assign.pickup_min),
                rawTime: assign.pickup_min
            });

            // Track max drop time
            if (assign.drop_min > maxDropMin) {
                maxDropMin = assign.drop_min;
            }
            vehicleUserIdInfo = vehicleId;
        });

        // Add ONE single dropoff stop at the end
        if (allStops.length > 0) {
             const dCoords = dropCoords.get(vehicleUserIdInfo) || [0, 0];
             allStops.push({
                stopType: "dropoff",
                location: {
                    type: "Point",
                    coordinates: dCoords
                },
                plannedTime: minutesToTime(maxDropMin),
                rawTime: maxDropMin
            });
        }

        // Sort stops by time
        allStops.sort((a, b) => a.rawTime - b.rawTime);

        // Remove rawTime before saving
        const finalStops = allStops.map(({ rawTime, ...stop }) => stop);

        if (finalStops.length > 0) {
            const startMin = allStops[0].rawTime;
            const endMin = allStops[allStops.length - 1].rawTime;
            
            tripsToCreate.push({
                fleet: fleet._id,
                vehicle: vehicleObjectId,
                date: tripDate,
                status: "scheduled",
                stops: finalStops,
                startTime: finalStops[0].plannedTime,
                endTime: finalStops[finalStops.length - 1].plannedTime,
                totalDuration: endMin - startMin // Duration in minutes
            });
        }
    }

    const createdTrips = await Trip.insertMany(tripsToCreate);
    return createdTrips;
}

// Create trips based on optimizer output
const createTrips = async (req, res) => {
    try {
        const { fleetId, date, optimizerResult } = req.body;
        const createdTrips = await processCreateTrips(fleetId, date, optimizerResult);

        res.status(201).json({
            success: true,
            message: "Trips created successfully",
            count: createdTrips.length,
            trips: createdTrips
        });

    } catch (e) {
        console.error("Create Trips Error:", e);
        res.status(500).json({ success: false, message: e.message });
    }
};

// Get trips with flexible filtering
const getTrips = async (req, res) => {
    try {
        const { 
            fleet, 
            vehicle, 
            status,
            employee, 
            startTime,
            endTime,
            page = 1, 
            limit = 10 
        } = req.query;

        const query = {};

        // Apply filters if they exist
        if (fleet) query.fleet = fleet;
        if (vehicle) query.vehicle = vehicle;
        if (status) query.status = status;
        if (employee) query['stops.employee'] = employee;

        // Date range filter
        if (startTime || endTime) {
            query.startTime = {};
            if (startTime) query.startTime.$gte = new Date(startTime);
            if (endTime) query.startTime.$lte = new Date(endTime);
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const trips = await Trip.find(query)
            .populate('vehicle')
            .populate('fleet', 'fleetId') 
            .sort({ date: -1, startTime: 1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Trip.countDocuments(query);

        res.json({
            success: true,
            count: trips.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: parseInt(page),
            trips
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get single trip details
const getTripById = async (req, res) => {
    try {
        const { id } = req.params;
        const trip = await Trip.findById(id)
            .populate('vehicle')
            .populate('fleet')
            .populate({
                path: 'stops.employee',
                select: 'name email phone' // Populate employee details in stops
            });

        if (!trip) {
            return res.status(404).json({ success: false, message: "Trip not found" });
        }

        res.json({ success: true, trip });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export { createTrips, getTrips, getTripById };