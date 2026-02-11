import xlsx from "xlsx";
import fs from "fs";
import axios from "axios";
import FormData from "form-data";
import { processFleetData } from "./fleet.controller.js";
import { processCreateTrips } from "./trip.controller.js";

const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No file uploaded" });
        }
        
        const { companyId, days: daysStr } = req.body;
        
        let days;
        try {
            days = daysStr ? JSON.parse(daysStr) : [];
        } catch (e) {
             days = ["Mon", "Tue", "Wed", "Thu", "Fri"]; // fallback
        }

        // Send file to optimizer using axios and form-data for reliability
        const formData = new FormData();
        // Append the file stream directly. form-data handles streams well and sets correct headers
        formData.append("file", fs.createReadStream(req.file.path), {
            filename: req.file.originalname,
            contentType: req.file.mimetype
        });
        
        const optimizerRes = await axios.post("http://localhost:8000/api/optimizer/", formData, {
            headers: {
                ...formData.getHeaders()
            },
            maxBodyLength: Infinity,
            maxContentLength: Infinity
        });
        
        const optimizerResult = optimizerRes.data;

        // Process file for DB creation
        const workbook = xlsx.readFile(req.file.path);
        
        const data = [];
        workbook.SheetNames.forEach(sheetName => {
            const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
            data.push(sheetData); 
        });
        
        const result = await processFleetData(companyId, data, days, optimizerResult);
        
        // After fleet creation, create trips
        if (result.success && result.fleet && result.fleet._id) {
            try {
                const trips = await processCreateTrips(result.fleet._id, new Date(), optimizerResult);
                result.tripCount = trips.length;
                result.trips = trips;
            } catch (tripError) {
                console.error("Error creating trips after fleet upload:", tripError);
                result.tripError = tripError.message;
            }
        }

        res.status(201).json(result);

    } catch (e) {
        console.error("Upload processing error:", e);
        const errorMsg = e.response?.data ? JSON.stringify(e.response.data) : e.message;
        res.status(500).json({ success: false, message: "Optimizer service failed: " + errorMsg });
    }
};

export { uploadFile };
