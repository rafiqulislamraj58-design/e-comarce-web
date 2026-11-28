import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      trim: true,
      default: "Moment Borka",
    },
    logo: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "01700000000",
    },
    whatsapp: {
      type: String,
      trim: true,
      default: "01700000000",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "support@momentborka.com",
    },
    address: {
      type: String,
      trim: true,
      default: "Dhaka, Bangladesh",
    },
    insideDhakaDeliveryCharge: {
      type: Number,
      min: 0,
      default: 60,
    },
    outsideDhakaDeliveryCharge: {
      type: Number,
      min: 0,
      default: 120,
    },
    // Optional SRS-compatible flat delivery configuration.
    deliveryCharge: {
      type: Number,
      min: 0,
      default: null,
    },
    freeDeliveryThreshold: {
      type: Number,
      min: 0,
      default: null,
    },
    bkashNumber: {
      type: String,
      trim: true,
      default: "",
    },
    nagadNumber: {
      type: String,
      trim: true,
      default: "",
    },
    announcementText: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export const Settings = mongoose.model("Settings", settingsSchema);