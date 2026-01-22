import { Schema, model } from "mongoose";


const companySchema = new Schema(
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
                type: Schema.Types.ObjectId,
                ref: "Vehicle",
                required: true
            },
        ],

        employees: [
            {
                type: Schema.Types.ObjectId,
                ref: "Employee"
            }
        ]
    },
    { timestamps: true }
);

export default model("Company", companySchema);