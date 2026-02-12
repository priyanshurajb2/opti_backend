// Controller for handling authentication
import jwt from "jsonwebtoken";
import passport from "passport";

const generateToken = (user, role) => {
    return jwt.sign(
        { id: user._id, role: role },
        process.env.JWT_SECRET,
        { expiresIn: "2d" }
    );
};

export const loginEmployee = (req, res, next) => {
    console.log("hello");
    passport.authenticate("employee-local", { session: false }, (err, user, info) => {
        if (err) {
            return next(err);
        }
        if (!user) {
            return res.status(401).json({ message: info ? info.message : "Invalid Credentials" });
        }
        
        const token = generateToken(user, "employee");
        res.json({ 
            message: "Logged in successfully", 
            token, 
            user: user, 
            role: "employee",
            redirectUrl: `/dashboard/${user._id}`
        });
    })(req, res, next);
};

export const loginCompany = (req, res, next) => {
    passport.authenticate("company-local", { session: false }, (err, user, info) => {
        if (err) {
            return next(err);
        }
        if (!user) {
            return res.status(401).json({ message: info ? info.message : "Invalid Credentials" });
        }

        const token = generateToken(user, "company");
        res.json({ 
            message: "Logged in successfully", 
            token, 
            user: user, 
            role: "company",
            redirectUrl: `/dashboard/${user._id}`
        });
    })(req, res, next);
};

export const googleCallback = (req, res) => {
    // req.user contains the authenticated company populated by passport
    const token = generateToken(req.user, "company");
    
    // Redirect to frontend with token
    res.redirect(`http://localhost:5173/auth/success?token=${token}&role=company&id=${req.user._id}&setup=${req.user.setup}`);
};


