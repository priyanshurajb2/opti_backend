import { Schema, model } from "mongoose";



const employeeSchema = new Schema(
    {
        name: String,

        // email in case for app to send notifications
        email: {
            type: String,
            unique: true
        },

        level: {
            type: Number, // priority level
            required: true
        },

        pickupLocation: {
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

        // destination seedhe company ki id se nikal lenge

        timeWindow: {
            startTime: {
                type: Date,
                required: true
            },
            endTime: {
                type: Date,
                required: true
            }
        },

        vehiclePreference: {
            type: String,
            enum: ["premium", "normal", "any"],
            required: true
        },

        sharingPreference: {
            type: String,
            enum: ["single", "double", "triple"],
            required: true
        },

        rideStatus: {
            type: String,
            enum: ["pending", "assigned", "completed"],
            default: "pending"
        },

        assignedVehicle: {
            type: Schema.Types.ObjectId,
            ref: "Vehicle"
        },

        company: {
            type: Schema.Types.ObjectId,
            ref: "Company",
            required: true
        }
    },

    level: {
      type: Number, // priority level
      required: true
    },

    pickupLocation: {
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

    // destination seedhe company ki id se nikal lenge

    timeWindow: {
      startTime: {
        type: Date,
        required: true
      },
      endTime: {
        type: Date,
        required: true
      }
    },

    vehiclePreference: {
      type: String,
      enum: ["premium", "normal", "any"],
      required: true
    },

    sharingPreference: {
      type: String,
      enum: ["single", "double", "triple"],
      required: true
    },

    rideStatus: {
      type: String,
      enum: ["pending", "assigned", "completed"],
      default: "pending"
    },

    assignedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle"
    },

    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true
    }
  },
  { timestamps: true }
);

<<<<<<< HEAD
export default mongoose.model("Employee", employeeSchema);
=======
export default model("Employee", employeeSchema);
>>>>>>> c06f08bde8eb2978d864b851058465ce6e97164d
