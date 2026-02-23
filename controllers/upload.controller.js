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
             days = ["Mon", "Tue", "Wed", "Thu", "Fri"]; 
        }

        // Send the file to our Python optimizer service
        const formData = new FormData();
        // Stream the file directly to keep memory usage low
        formData.append("file", fs.createReadStream(req.file.path), {
            filename: req.file.originalname,
            contentType: req.file.mimetype
        });
        
        const optimizerRes = await axios.post(
          `${OPTI_URL}/api/optimizer/`,
          formData,
          {
            headers: {
              ...formData.getHeaders(),
            },
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
          },
        );
        
        const optimizerResult = optimizerRes.data;

        // Open the Excel file to process fleet data for our DB
        const workbook = xlsx.readFile(req.file.path);
        
        const data = [];
        workbook.SheetNames.forEach(sheetName => {
            const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
            data.push(sheetData); 
        });
        
        const result = await processFleetData(companyId, data, days, optimizerResult, req.file.filename);
        
        // Once the fleet is ready, generate the trips immediately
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
