import express from "express";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import employeeschema from "../employee/employeeschema.js";
import companyschema from "../company/companyschema.js";

// mock database
// const users = [
//     {
//         email: "e01@tc_01.com",
//         password: "password123",
//         name: "John Doe",
//         level: 1,
//         role: "employee"
//     },
//     {
//         email: "e02@tc_01.com",
//         password: "password456",
//         name: "Jane Smith",
//         level: 2,
//         role: "employee"
//     },
//     {
//         email: "e03@tc_01.com",
//         password: "password789",
//         name: "Alice Johnson",
//         level: 3,
//         role: "employee"
//     },
//     {
//         email: "admin@tc_01.com",
//         password: "adminpass",
//         name: "Admin User",
//         role: "company"
//     }
// ];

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
                return done(null, false, { message: "Employee not found" });
            }
            
            const user = fetchUser.toObject();
            if (user.password !== password) {
                return done(null, false, { message: "Incorrect password" });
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
                return done(null, false, { message: "Company user not found" });
            }
            
            const user = fetchUser.toObject();
            if (user.password !== password) {
                return done(null, false, { message: "Incorrect password" });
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
    //   let fetchUser = await employeeschema.findOne({ email: email });
    //   const user = fetchUser.toObject();
    const user = users.find(u => u.email === email);
    done(null, user);
});


