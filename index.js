import dotenv from "dotenv"
import express from "express"
import session from "express-session"
import passport from "passport"
import cors from "cors"
import connectDB from "./utils/DB.js"
import loginRoutes from "./modules/login/login.routes.js"
import "./modules/login/login.controller.js"

dotenv.config()

const app = express()

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

app.use(express.json())

// Connect to Database
//connectDB();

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

app.listen(process.env.PORT, () => {
    console.log(`Server started on port ${process.env.PORT}`);
})





