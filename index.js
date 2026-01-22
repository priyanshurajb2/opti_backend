import dotenv from "dotenv"
import express from "express"
import session from "express-session"
import passport from "passport"
import cors from "cors"
import connectDB from "./utils/DB.js"
import uploadRoutes from "./routes/upload.route.js";
import loginRoutes from "./modules/login/login.routes.js"
import vehicleRouter from "./modules/vehicle/vehicles.route.js";
import "./modules/login/login.controller.js"

const app = express();

app.use(express.json());

app.use("/api", uploadRoutes);

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

// Connect to Database
connectDB();

// session middleware
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { 
      maxAge: 1000 * 60 * 60 * 24 * 10 // 10 days
  } 
}));

// initialize passport and session
app.use(passport.initialize());
app.use(passport.session());

// auth routes
app.use("/auth", loginRoutes);

// vehicle routes

app.use("/api/vehicles", vehicleRouter);

app.listen(process.env.PORT, () => {
    console.log(`Server started on port ${process.env.PORT}`);
})





