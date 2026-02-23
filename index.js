import dotenv from "dotenv";
import express from "express";
import passport from "passport";
import cors from "cors";
import connectDB from "./utils/DB.js";
import uploadRoutes from "./routes/upload.route.js";
import loginRoutes from "./modules/login/login.routes.js";
import "./modules/login/passport.config.js";
import vehicleRoutes from "./routes/vehicle.routes.js";
import companyRoutes from "./routes/company.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import fleetRoutes from "./routes/fleet.routes.js";
import tripRoutes from "./routes/trip.routes.js";
import dynamicRoutes from "./routes/dynamic.route.js";

dotenv.config();

const app = express();

const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.FRONTEND_URL?.trim(),
      "http://localhost:5173",
    ];
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// ✅ Apply CORS before anything else
app.use(cors(corsOptions));

// ✅ Manually handle preflight
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", req.headers.origin);
  res.header("Access-Control-Allow-Credentials", "true");
  res.header(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,DELETE,PATCH,OPTIONS",
  );
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());

connectDB();

app.use((req, res, next) => {
  console.log("Origin:", req.headers.origin);
  console.log("Method:", req.method);
  next();
});

app.use(passport.initialize());

app.use("/vehicle", vehicleRoutes);
app.use("/employee", employeeRoutes);
app.use("/company", companyRoutes);
app.use("/", uploadRoutes);
app.use("/auth", loginRoutes);
app.use("/fleet", fleetRoutes);
app.use("/trip", tripRoutes);
app.use("/dynamic", dynamicRoutes);

app.listen(process.env.PORT, () => {
  console.log(`Server started on port ${process.env.PORT}`);
});
