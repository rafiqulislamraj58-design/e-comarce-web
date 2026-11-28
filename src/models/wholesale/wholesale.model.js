import mongoose from "mongoose";

const wholesaleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    businessName: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
    },
    estimatedQuantity: {
      type: Number,
      required: [true, "Estimated quantity is required"],
      min: [5, "Minimum wholesale quantity is 5 pieces"],
    },
    message: {
      type: String,
      required: [true, "Inquiry message is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Contacted", "Approved", "Rejected"],
      default: "Pending",
    },
    adminNote: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export const Wholesale = mongoose.model("Wholesale", wholesaleSchema);