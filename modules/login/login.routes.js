// routes for handling authentication
import express from "express";
import passport from "passport";
import { loginEmployee, loginCompany, googleCallback } from "../../controllers/auth.controller.js";

const router = express.Router();

// Login
router.post("/login/employee", loginEmployee);
router.post("/login/company", loginCompany);

// Google OAuth Routes
router.get("/google", passport.authenticate("google-company", { scope: ["profile", "email"] }));

router.get("/google/callback", 
  passport.authenticate("google-company", { session: false, failureRedirect: "/login/failed" }),
  googleCallback
);

// Verify Token (Stateless "Session" Check)
router.get("/verify", passport.authenticate("jwt", { session: false }), (req, res) => {
    res.json({ user: req.user, role: req.user.role });
});

// Logout (Client should delete token)
router.post("/logout", (req, res) => {
    res.json({ message: "Logged out (Client should remove token)" });
});

export default router;