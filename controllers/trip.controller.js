import Trip from "../modules/trip/tripschema.js";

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

export { getTrips, getTripById };