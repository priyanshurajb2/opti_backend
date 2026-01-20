import express from "express";
import upload from "../utils/multer.js";

const router = express.Router();

router.post(
  "/upload",
  upload.single("file"),
  (req, res) => {
    res.json({
      message: "File uploaded successfully",
      file: req.file
    });
  }
);

export default router;
