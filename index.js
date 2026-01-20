import express from "express";
import uploadRoutes from "./routes/upload.route.js";

const app = express();

app.use(express.json());

app.use("/api", uploadRoutes);

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
