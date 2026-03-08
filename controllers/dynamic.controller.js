import Fleet from "../modules/fleet/fleetschema.js";
import fs from "fs";
import path from "path";
import xlsx from "xlsx";
import axios from "axios";
import FormData from "form-data";
import { processCreateTrips } from "./trip.controller.js";
import Trip from "../modules/trip/tripschema.js";
import EmployeeAttr from "../modules/attributes/empattSchema.js";
import Vehicle from "../modules/vehicle/vehicleschema.js";
import Employee from "../modules/employee/employeeschema.js";
import { processCreateEmployees } from "./employee.controller.js";

export const processDynamicUpdate = async (req, res) => {
  try {
    const { companyId, fleetId, changes } = req.body;

    if (!companyId || !fleetId || !changes) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    // fetch fleet by companyId and fleetId
    const fleet = await Fleet.findOne({ company: companyId, _id: fleetId });
    if (!fleet) {
      return res.status(404).json({ success: false, message: "Fleet not found" });
    }

    if (!fleet.link) {
      return res.status(400).json({ success: false, message: "Fleet does not have a Cloudinary file URL" });
    }

    // Download Excel file from Fleet.link (Cloudinary URL)
    const excelResponse = await axios.get(fleet.link, { responseType: "arraybuffer" });
    const workbook = xlsx.read(excelResponse.data, { type: "buffer" });

    // Read original employees from first sheet
    const originalEmployees = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    const existingIds = new Set(originalEmployees.map(e => String(e.employee_id || e.employeeId)));

    // Transform changes to backend-compatible format
    const changesArray = Array.isArray(changes) ? changes : [changes];
    const transformedChanges = changesArray.map(change => {
      const id = change.employee_id || change.employeeId;
      let requestType = "UPDATE"; // default

      const actionInput = change.action || change.type || change.request_type;
      if (actionInput) {
        const act = String(actionInput).toUpperCase();
        if (act === "DELETE" || act === "REMOVE") requestType = "DELETE";
        else if (act === "ADD" || act === "CREATE") requestType = "ADD";
        else if (act === "UPDATE" || act === "EDIT" || act === "MODIFY") requestType = "UPDATE";
      } else {
        requestType = existingIds.has(String(id)) ? "UPDATE" : "ADD";
      }

      const sampleEmp = originalEmployees[0] || {};
      const dropLat = sampleEmp.drop_lat;
      const dropLng = sampleEmp.drop_lng;

      return {
        ...change,
        request_type: requestType,
        employee_id: id,
        pickup_lat: change.pickup_lat || change.pickupLat || change.pickupLocation?.coordinates?.[1],
        pickup_lng: change.pickup_lng || change.pickupLng || change.pickupLocation?.coordinates?.[0],
        drop_lat: dropLat,
        drop_lng: dropLng,
        earliest_pickup: change.earliest_pickup || change.earliestPickup || change.timeWindow?.startTime,
        latest_drop: change.latest_drop || change.latestDrop || change.timeWindow?.endTime,
        priority: change.priority || 0,
        vehicle_preference: change.vehicle_preference || change.vehiclePreference || "any",
        sharing_preference: change.sharing_preference || change.sharingPreference || "any",
      };
    });

    // Create a temporary CSV for changes
    const changesWorkbook = xlsx.utils.book_new();
    const changesSheet = xlsx.utils.json_to_sheet(transformedChanges);
    xlsx.utils.book_append_sheet(changesWorkbook, changesSheet, "Changes");
    const tempFilePath = path.join("/tmp", `temp_changes_${Date.now()}.csv`);
    xlsx.writeFile(changesWorkbook, tempFilePath, { bookType: "csv" });

    // Send files to Python optimizer
    const formData = new FormData();
    formData.append("static_file_url", fleet.link); // Use the URL instead of local path
    formData.append("dynamic_file", fs.createReadStream(tempFilePath), {
      filename: path.basename(tempFilePath),
      contentType: "text/csv"
    });
    formData.append("company_id", companyId);

    const optimizerRes = await axios.post(
      `${process.env.OPTI_URL}/api/dynamic?company_id=${companyId}`,
      formData,
      { headers: { ...formData.getHeaders() }, maxBodyLength: Infinity, maxContentLength: Infinity }
    );

    fs.unlinkSync(tempFilePath); // clean up temp file
    const optimizerResult = optimizerRes.data;

    // Delete old trips and employee attributes for this fleet
    await Trip.deleteMany({ fleet: fleetId });
    await EmployeeAttr.deleteMany({ fleet: fleetId });

    // Create new trips using optimizerResult
    const createdTrips = await processCreateTrips(fleetId, new Date(), optimizerResult);

    // Update fleet metrics
    if (optimizerResult.metrics) {
      fleet.metrics = optimizerResult.metrics;
      await fleet.save();
    }

    // Re-create employee attributes based on optimizer result
    const employeeDataMap = new Map();
    originalEmployees.forEach(emp => {
      const id = emp.employee_id || emp.employeeId;
      if (id) employeeDataMap.set(String(id), emp);
    });

    const attributesToCreate = [];
    const assignedEmployeeIds = new Set((optimizerResult.vehicles || []).map(v => String(v.employee_id)));
    const existingEmployees = await Employee.find({ employeeId: { $in: Array.from(employeeDataMap.keys()) } });

    const existingEmployeeMap = new Map();
    existingEmployees.forEach(e => existingEmployeeMap.set(String(e.employeeId), e._id));

    for (const [empIdKey, data] of employeeDataMap.entries()) {
      if (!assignedEmployeeIds.has(empIdKey)) continue;
      const empObjectId = existingEmployeeMap.get(empIdKey);
      if (!empObjectId) continue;

      attributesToCreate.push({
        employee: empObjectId,
        fleet: fleetId,
        company: companyId,
        pickupLocation: { type: "Point", coordinates: [Number(data.pickup_lng) || 0, Number(data.pickup_lat) || 0] },
        priority: Number(data.priority) || 0,
        timeWindow: { startTime: data.earliest_pickup, endTime: data.latest_drop },
        sharingPreference: data.sharing_preference || "any",
        vehiclePreference: data.vehicle_preference || "any",
        assignedVehicle: null
      });
    }

    if (attributesToCreate.length > 0) {
      await EmployeeAttr.insertMany(attributesToCreate);
    }

    res.status(200).json({
      success: true,
      message: "Dynamic optimization successful",
      result: optimizerResult,
      tripsCreated: createdTrips.length,
      attributesUpdated: attributesToCreate.length
    });

  } catch (error) {
    console.error("Dynamic route error:", error);
    res.status(500).json({
      success: false,
      message: "Dynamic optimization failed",
      error: error.message,
      details: error.response ? error.response.data : null
    });
  }
};
