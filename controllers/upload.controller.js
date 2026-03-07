import xlsx from "xlsx";
import fs from "fs";
import axios from "axios";
import FormData from "form-data";
import { processFleetData } from "./fleet.controller.js";
import { processCreateTrips } from "./trip.controller.js";

const uploadFile = async (req, res) => {
  try {
    console.log("[uploadFile] called");
    if (!req.file) {
      console.error("[uploadFile] no file on request");
      return res
        .status(400)
        .json({ success: false, message: "No file uploaded" });
    }

    console.log("[uploadFile] req.file:", {
      originalname: req.file.originalname,
      filename: req.file.filename,
      path: req.file.path,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });

    const { companyId, days: daysStr } = req.body;
    console.log("[uploadFile] req.body:", { companyId, daysStr });

    let days;
    try {
      days = daysStr ? JSON.parse(daysStr) : [];
    } catch (e) {
      days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
      console.warn(
        "[uploadFile] failed to parse daysStr, defaulting:",
        daysStr,
        e && e.message,
      );
    }

    // Send the file to our Python optimizer service
    const formData = new FormData();
    // Stream the file directly to keep memory usage low
    formData.append("file", fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    try {
      const optiUrl = process.env.OPTI_URL;
      console.log("[uploadFile] resolved OPTI_URL:", optiUrl);
      if (!optiUrl) {
        throw new Error("OPTI_URL is not defined in environment");
      }
      console.log(
        "[uploadFile] calling optimizer at:",
        `${optiUrl}/api/optimizer/`,
      );
      console.log("[uploadFile] formData headers:", formData.getHeaders());
      const optimizerRes = await axios.post(
        `${optiUrl}/api/optimizer/`,
        formData,
        {
          headers: {
            ...formData.getHeaders(),
          },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        },
      );
      console.log(
        "[uploadFile] optimizer response status:",
        optimizerRes.status,
      );
      // avoid logging very large bodies in prod; log shape/keys instead
      console.log(
        "[uploadFile] optimizer response headers:",
        optimizerRes.headers && Object.keys(optimizerRes.headers),
      );
      const optimizerResult = optimizerRes.data;
      console.log(
        "[uploadFile] optimizerResult keys:",
        optimizerResult && Object.keys(optimizerResult),
      );

      // Attach optimizerResult to a variable in outer scope for later use
      req.optimizerResult = optimizerResult;
    } catch (optimizerError) {
      console.error(
        "[uploadFile] optimizer call failed:",
        optimizerError && optimizerError.message,
      );
      if (optimizerError.response) {
        console.error(
          "[uploadFile] optimizer response data:",
          optimizerError.response.data,
        );
        console.error(
          "[uploadFile] optimizer response status:",
          optimizerError.response.status,
        );
      }
      throw optimizerError; // let outer catch handle response to client
    }

    // Open the Excel file to process fleet data for our DB
    console.log(
      "[uploadFile] reading workbook from:",
      req.file.path,
      "exists:",
      fs.existsSync(req.file.path),
    );
    const workbook = xlsx.readFile(req.file.path);

    const data = [];
    workbook.SheetNames.forEach((sheetName) => {
      const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
      data.push(sheetData);
    });

    console.log(
      "[uploadFile] calling processFleetData with companyId, data sheets:",
      companyId,
      workbook.SheetNames,
    );
    const result = await processFleetData(
      companyId,
      data,
      days,
      req.optimizerResult || {},
      req.file.filename,
    );
    console.log("[uploadFile] processFleetData result:", {
      success: result && result.success,
      fleetId: result && result.fleet && result.fleet._id,
      tripCount: result && result.tripCount,
    });

    // Once the fleet is ready, generate the trips immediately
    if (result.success && result.fleet && result.fleet._id) {
      try {
        console.log(
          "[uploadFile] creating trips for fleetId:",
          result.fleet._id,
        );
        const trips = await processCreateTrips(
          result.fleet._id,
          new Date(),
          req.optimizerResult || {},
        );
        result.tripCount = trips.length;
        result.trips = trips;
        console.log("[uploadFile] created trips count:", trips.length);
      } catch (tripError) {
        console.error(
          "[uploadFile] Error creating trips after fleet upload:",
          tripError && tripError.message,
        );
        result.tripError = tripError.message;
      }
    }

    console.log("[uploadFile] sending success response");
    res.status(201).json(result);
  } catch (e) {
    console.error("Upload processing error:", e);
    const errorMsg = e.response?.data
      ? JSON.stringify(e.response.data)
      : e.message;
    res.status(500).json({
      success: false,
      message: "Optimizer service failed: " + errorMsg,
    });
  }
};

export { uploadFile };
