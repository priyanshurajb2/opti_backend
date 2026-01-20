const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
    {
        vehicleId: {
            type: String,
            required: true,
            unique: true
        },

        fuelType: {
            type: String,
            enum: ["petrol", "diesel", "electric"],
            required: true
        },

        vehicleMode: {
            type: String,
            enum: ["2-wheeler", "4-wheeler", "van"],
            required: true
        },

        seatingCapacity: {
            type: Number,
            required: true
        },

        costPerKm: {
            type: Number,
            required: true
        },

        performance: {
            averageMileage: Number,
            averageSpeed: Number,
            vehicleAge: Number
        },

        currentLocation: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },
            coordinates: {
                type: [Number], // [longitude, latitude]
                required: true
            }
        }
        ,

        availableFrom: {
            type: Date,
            required: true
        },

        company: {
            type: mongoose.Schema.Types.ObjectId,
            // store the reference of company collection
            ref: "Company",
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Vehicle", vehicleSchema);
