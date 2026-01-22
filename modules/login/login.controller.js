import express from "express";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcrypt";
import employeeschema from "../employee/employeeschema.js";
import companyschema from "../company/companyschema.js";

// PASSPORT STRATEGY
passport.use('employee-local', new LocalStrategy(
    { usernameField: "email" },
    async (email, password, done) => {
        // console.log("Authenticating employee:", email);
        try {
            let fetchUser = await employeeschema.findOne({ email: email });

            
            //sample database
            // const user = users.find(u => u.email === email && u.role === 'employee');
            
            if (!fetchUser) {
                return done(null, false, { message: "Invalid Credentials" });
            }
            
            const user = fetchUser.toObject();
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return done(null, false, { message: "Invalid Credentials" });
            }

            return done(null, user);
        }
        catch (err) {
            return done(err);
        }

    }
));

passport.use('company-local', new LocalStrategy(
    { usernameField: "email" },
    async (email, password, done) => {
        // console.log("Authenticating company user:", email);
        try {
            let fetchUser = await companyschema.findOne({ email: email });
            
            //sample database
            //const user = users.find(u => u.email === email && u.role === 'company');
            
            if (!fetchUser) {
                return done(null, false, { message: "Invalid Credentials" });
            }
            
            const user = fetchUser.toObject();
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return done(null, false, { message: "Invalid Credentials" });
            }

            return done(null, user);
        }
        catch (err) {
            return done(err);
        }

    }
));


//stores the ID in the session
passport.serializeUser((user, done) => {
    done(null, user.email); // Using email as unique ID
});

// find user by ID stored in session
passport.deserializeUser(async (email, done) => {
    let fetchUser = await employeeschema.findOne({ email: email });
    const user = fetchUser.toObject();
    // const user = users.find(u => u.email === email);
    done(null, user);
});


