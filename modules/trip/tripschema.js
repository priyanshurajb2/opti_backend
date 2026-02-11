import { Schema, model } from "mongoose";

const tripSchema = new Schema(
    {
        fleet: {
            type: Schema.Types.ObjectId,
            ref: "Fleet",
            required: true
        },
        vehicle: {
            type: Schema.Types.ObjectId,
            ref: "Vehicle",
            required: true
        },
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ["scheduled", "in-progress", "completed", "cancelled"],
            default: "scheduled"
        },
        stops: [
            {
                stopType: {
                    type: String,
                    enum: ["pickup", "dropoff"],
                    default: "pickup"
                },
                employee: {
                    type: Schema.Types.ObjectId,
                    ref: "Employee",
                    required: false
                },
                location: {
                    type: {
                        type: String,
                        enum: ["Point"],
                        default: "Point"
                    },
                    coordinates: {
                        type: [Number], // [lon, lat]
                        required: true
                    }
                },
                plannedTime: {
                    type: String,
                    required: true
                },
                actualTime: {
                    type: Date
                },
                status: {
                    type: String,
                    enum: ["pending", "completed", "skipped"],
                    default: "pending"
                }
            }
        ],
        startTime: {
            type: String,
            required: true
        },
        endTime: {
            type: String
        },
        totalDistance: {
            type: Number,
            default: 0
        },
        totalDuration: {
            type: Number, // In minutes
            default: 0
        }
    },
    { timestamps: true }
);

tripSchema.index({ fleet: 1, date: 1 });
tripSchema.index({ vehicle: 1, date: 1 });

const Trip = model("Trip", tripSchema);
export default Trip;
