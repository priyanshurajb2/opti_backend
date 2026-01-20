// routes for handling authentication
import express from "express";
import passport from "passport";

const router = express.Router();
const app = express();

// Login
router.post("/login/employee", passport.authenticate("employee-local"), (req, res) => {
    res.json({ message: "Logged in successfully", user: req.user });
});
router.post("/login/company", passport.authenticate("company-local"), (req, res) => {
    res.json({ message: "Logged in successfully", user: req.user });
});

// Check Auth Status
router.get("/session", (req, res) => {
    if (req.isAuthenticated()) {
        res.json({ user: req.user });
    } else {
        res.status(401).json({ user: null });
    }
});

// Logout
router.post("/logout", (req, res) => {
    req.logout((err) => {
        if (err) return next(err);
        res.json({ message: "Logged out" });
    });
});

export default router;