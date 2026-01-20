const mongoose = require("mongoose");


const companySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },

        location: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },
            coordinates: {
                type: [Number],
                required: true
            }
        }
        ,

        vehicles: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Vehicle"
            }
        ],

        employees: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Employee"
            }
        ]
    },
    { timestamps: true }
);

module.exports = mongoose.model("Company", companySchema);
