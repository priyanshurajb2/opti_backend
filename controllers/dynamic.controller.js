import Fleet from "../modules/fleet/fleetschema.js";
import fs from "fs";
import path from "path";
import xlsx from "xlsx";
import axios from "axios";
import FormData from "form-data";
import { fileURLToPath } from "url";
import { processCreateTrips } from "./trip.controller.js";
import Trip from "../modules/trip/tripschema.js";
import EmployeeAttr from "../modules/attributes/empattSchema.js";
import Vehicle from "../modules/vehicle/vehicleschema.js";
import Employee from "../modules/employee/employeeschema.js";
import { processCreateEmployees } from "./employee.controller.js";

// Fix for __dirname in ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const processDynamicUpdate = async (req, res) => {
    try {
        const { companyId, fleetId, changes } = req.body;
        console.log("Received dynamic update request:", { companyId, fleetId, changes });
        if (!companyId || !fleetId || !changes) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        // fetch fleet by companyId and fleetId
        const fleet = await Fleet.findOne({ company: companyId, _id: fleetId });
        if (!fleet) {
            return res.status(404).json({ success: false, message: "Fleet not found" });
        }

        const fleetId_num = fleet.fleetId.split("-")[1];
        // fetch the xlsx file from the uploads folder using the fleetId_num
        // Assume uploads is at the root level relative to routes folder (controller uses ../uploads)
        const uploadsDir = path.join(__dirname, "../uploads");
        const filePath = path.join(uploadsDir, `${fleetId_num}.xlsx`);

        if (!fs.existsSync(filePath)) {
            console.log("Fleet data file not found at path:", filePath);
            return res.status(404).json({ success: false, message: "Fleet data file not found" });
        }

        // Create a temporary CSV file for changes
        const changesWorkbook = xlsx.utils.book_new();
        // Ensure changes is an array
        const changesArrayRaw = Array.isArray(changes) ? changes : [changes];

        // Read the original file to know which IDs exist
        const workbook = xlsx.readFile(filePath);
        const originalEmployees = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
        const existingIds = new Set(originalEmployees.map(e => String(e.employee_id || e.employeeId)));

        // Transform changes to match the backend 'request_type' expectation
        const changesArray = changesArrayRaw.map(change => {
            const id = change.employee_id || change.employeeId;
            const actionInput = change.action || change.type || change.request_type; 
            
            let requestType = "UPDATE"; // Default to UPDATE if ID exists

            if (actionInput) {
                const act = String(actionInput).toUpperCase();
                if (act === "DELETE" || act === "REMOVE") requestType = "DELETE";
                else if (act === "ADD" || act === "CREATE") requestType = "ADD";
                else if (act === "UPDATE" || act === "EDIT" || act === "MODIFY") requestType = "UPDATE";
            } else {
                // Auto-detect based on existence
                if (existingIds.has(String(id))) {
                    requestType = "UPDATE";
                } else {
                    requestType = "ADD";
                }
            }
            
            // Map common fields to the expected column names if necessary
            // The backend iterates over columns in 'r' and updates df_emp.
            // So we just need to ensure the keys match the Excel column headers.
            
            // Get valid fleet constants from the first employee row.
            const sampleEmp = originalEmployees[0] || {};
            const dropLat = sampleEmp.drop_lat;
            const dropLng = sampleEmp.drop_lng;

            // Normalize input keys just in case.
            // Note: We prioritize existing snake_case keys if present in 'change'.
            const pickupLat = change.pickup_lat || change.pickupLat || change.pickupLocation?.coordinates?.[1]; 
            const pickupLng = change.pickup_lng || change.pickupLng || change.pickupLocation?.coordinates?.[0];
            const earliestPickup = change.earliest_pickup || change.earliestPickup || change.timeWindow?.startTime;
            const latestDrop = change.latest_drop || change.latestDrop || change.timeWindow?.endTime;
            const priority = change.priority;
            const vehiclePreference = change.vehicle_preference || change.vehiclePreference;
            const sharingPreference = change.sharing_preference || change.sharingPreference;


            return {
                ...change,
                request_type: requestType,
                employee_id: id,
                // Ensure critical fields are snake_case for Python backend
                pickup_lat: pickupLat, 
                pickup_lng: pickupLng,
                drop_lat: dropLat, // Fill fleet default
                drop_lng: dropLng, // Fill fleet default
                earliest_pickup: earliestPickup,
                latest_drop: latestDrop,
                vehicle_preference: vehiclePreference,
                sharing_preference: sharingPreference,
                priority: priority
            };
        });

        const changesSheet = xlsx.utils.json_to_sheet(changesArray);
        xlsx.utils.book_append_sheet(changesWorkbook, changesSheet, "Changes");

        const tempFileName = `temp_changes_${Date.now()}.csv`;
        const tempFilePath = path.join(uploadsDir, tempFileName);
        xlsx.writeFile(changesWorkbook, tempFilePath, { bookType: "csv" });

        // Send both files to the python optimizer
        const formData = new FormData();
        // Append original file as 'static_file' (as required by API)
        formData.append("static_file", fs.createReadStream(filePath), {
            filename: `${fleetId_num}.xlsx`
        });
        
        // Append changes file as 'dynamic_file' (as required by API)
        formData.append("dynamic_file", fs.createReadStream(tempFilePath), {
            filename: tempFileName,
            contentType: 'text/csv'
        });

        // Add any other necessary fields
        formData.append("company_id", companyId);
        
        // Pass company_id as query param as well to cover both cases
        const optimizerRes = await axios.post(
          `${OPTI_URL}/api/dynamic?company_id=${companyId}`,
          formData,
          {
            headers: {
              ...formData.getHeaders(),
            },
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
          },
        );

        // Clean up temporary file
        try {
            fs.unlinkSync(tempFilePath);
        } catch (err) {
            console.warn("Failed to delete temp file:", tempFilePath);
        }

        const optimizerResult = optimizerRes.data;
        
        // after results came, remove all the trips associated with this fleet id and use the optimiser result to create new trips. Update the vehicles and employees attributes to settle with the result and change the fleet metrices to new ones.

        // 1. Fetch existing employee attributes to map employeeId -> Employee ObjectId
        // This ensures we reuse the same Employee documents and don't create duplicates or lose references
        let newEmp = null;
        if (changes.request_type == "ADD") {
            const newEmployee = await Employee.findOne({ employeeId: String(changesArray[0].employee_id), company: companyId });
            console.log("New employee found for addition:", newEmployee);
            if (!newEmployee) {
                // create a new employee document if it doesn't exist (this is a fallback, ideally the employee should already exist in the DB)
                const res = await processCreateEmployees([{ employeeId: String(changesArray[0].employee_id), company: companyId, name: changesArray[0].employee_id }]);
                console.log("Created new employee:", res);
                if (res.success && res.employees && res.employees.length > 0) {
                    newEmployee = res.employees[0];
                } else {
                    console.error("Failed to create new employee for addition:", res);
                    return res.status(500).json({ success: false, message: "Failed to create new employee for addition" });
                }
            }
            newEmp = newEmployee;
            
            // add this employee to the existing employee attributes with default values (we can update them later based on optimizer result)
            const newAttr = new EmployeeAttr({
                employee: newEmployee._id,
                fleet: fleetId,
                company: companyId,
                pickupLocation: {
                    type: "Point",
                    coordinates: [0, 0] // default location, can be updated later
                },
                priority: 0,
                timeWindow: {
                    startTime: "08:00",
                    endTime: "18:00"
                },
                sharingPreference: "any",
                vehiclePreference: "any",
                assignedVehicle: null
            });
            await newAttr.save();
        }
        const currentAttrs = await EmployeeAttr.find({ fleet: fleetId }).populate('employee');
        console.log("Current employee attributes before update:", currentAttrs);
        
        const existingEmployeeMap = new Map();
        
        currentAttrs.forEach(attr => {
            if (attr.employee && attr.employee.employeeId) {
                existingEmployeeMap.set(String(attr.employee.employeeId), attr.employee._id);
            }
        });

        // 2. Remove all trips associated with this fleet id and also all employee attributes for this fleet
        await Trip.deleteMany({ fleet: fleetId });
        await EmployeeAttr.deleteMany({ fleet: fleetId });

        // 3. Use the optimiser result to create new trips
        const createdTrips = await processCreateTrips(fleetId, new Date(), optimizerResult);

        // 4. Update the fleet metrics
        if (optimizerResult.metrics) {
            fleet.metrics = optimizerResult.metrics;
            await fleet.save();
        }

        // 5. Create new employee attributes based on the excel file and optimizer result
        // Note: originalEmployees was already read earlier in step 0.
        
        // Map original employees by ID for easy lookup
        const employeeDataMap = new Map();
        originalEmployees.forEach(emp => {
            const id = emp.employee_id || emp.employeeId;
            if (id) employeeDataMap.set(String(id), emp);
        });
        if (newEmp) {
            // Add the newly created employee to the map so it gets processed in the loop below
            employeeDataMap.set(String(newEmp.employeeId), {
                employee_id: newEmp.employeeId,
                pickup_lat: changesArray[0].pickup_lat || 0,
                pickup_lng: changesArray[0].pickup_lng || 0,
                earliest_pickup: changesArray[0].earliest_pickup || "08:00",
                latest_drop: changesArray[0].latest_drop || "18:00",
                priority: changesArray[0].priority || 0,
                vehicle_preference: changesArray[0].vehicle_preference || "any",
                sharing_preference: changesArray[0].sharing_preference || "any"
            });
        }

        // Apply changes from the request to our local map to get the most up-to-date employee data
        if (Array.isArray(changes)) {
            changes.forEach(change => {
                const id = change.employee_id || change.employeeId;
                if (!id) return;

                const action = change.action || (change.type ? change.type : 'edit'); 
                
                if (action === 'delete' || action === 'remove') {
                    employeeDataMap.delete(String(id));
                } else {
                    const existing = employeeDataMap.get(String(id)) || {};
                    employeeDataMap.set(String(id), { ...existing, ...change });
                }
            });
        }
        
        // Extract assigned employee IDs from optimizer result
        const assignedEmployeeIds = new Set((optimizerResult.vehicles || []).map(v => String(v.employee_id)));

        // Try to find any missing employees (newly added ones) from the DB directly if they weren't in the previous attributes
        const missingIds = [];
        for (const empIdKey of employeeDataMap.keys()) {
           if (!existingEmployeeMap.has(String(empIdKey)) && assignedEmployeeIds.has(String(empIdKey))) {
               missingIds.push(empIdKey);
           }
        }
        
        if (missingIds.length > 0) {
            const Employee = (await import("../modules/employee/employeeschema.js")).default;
            const newDbEmployees = await Employee.find({ employeeId: { $in: missingIds } });
            newDbEmployees.forEach(e => {
                existingEmployeeMap.set(String(e.employeeId), e._id);
            });
        }

        const attributesToCreate = [];

        for (const [empIdKey, data] of employeeDataMap.entries()) {
            // Filter: Only add attributes for employees present in the optimizer assignment list
            if (!assignedEmployeeIds.has(String(empIdKey))) {
                continue;
            }

            const empObjectId = existingEmployeeMap.get(String(empIdKey));
            
            if (!empObjectId) {
                console.warn(`Employee ${empIdKey} found in optimization but not linked to a DB Employee. Skipping.`);
                continue;
            }

            // Construct the attribute object
            attributesToCreate.push({
                employee: empObjectId,
                fleet: fleetId,
                company: companyId,
                pickupLocation: {
                    type: "Point",
                    coordinates: [Number(data.pickup_lng) || 0, Number(data.pickup_lat) || 0]
                },
                priority: Number(data.priority) || 0,
                timeWindow: {
                    startTime: data.earliest_pickup,
                    endTime: data.latest_drop
                },
                sharingPreference: data.sharing_preference || "any",
                vehiclePreference: data.vehicle_preference || "any",
                assignedVehicle: null
            });
        }

        if (attributesToCreate.length > 0) {
           await EmployeeAttr.insertMany(attributesToCreate);
        }

        // 5. Return result
        // We skip vehicle assignment logic as requested for now.
        
        res.status(200).json({
            success: true,
            message: "Dynamic optimization successful",
            result: optimizerResult,
            tripsCreated: createdTrips.length,
            attributesUpdated: attributesToCreate.length
        });

    } catch (error) {
        console.error("Dynamic route error:", error);
        if (error.response) {
            console.error("Error Response Data:", JSON.stringify(error.response.data, null, 2));
        }
        res.status(500).json({
            success: false,
            message: "Dynamic optimization failed",
            error: error.message,
            details: error.response ? error.response.data : null
        });
    }
};
