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
                ref: "Vehicle"
            }
        ],

        employees: [
            {
                type: Schema.Types.ObjectId,
                ref: "Employee"
            }
        ]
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
    },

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

<<<<<<< HEAD
export default mongoose.model("Company", companySchema);
=======
export default model("Company", companySchema);
>>>>>>> c06f08bde8eb2978d864b851058465ce6e97164d
