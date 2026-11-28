import mongoose from "mongoose";
import multer from "multer";
import { env } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode = Number(err.statusCode) || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors;

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = "Invalid resource identifier";
  } else if (err?.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
    errors = Object.keys(err.keyPattern || {}).map((field) => ({
      field,
      message: `${field} already exists`,
    }));
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    message = err.code === "LIMIT_FILE_SIZE"
      ? "Image file must not exceed 5MB"
      : "Invalid file upload";
  } else if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON request body";
  }

  if (statusCode >= 500) {
    message = "Internal Server Error";
    errors = undefined;
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(Array.isArray(errors) && errors.length > 0 && { errors }),
    ...(env.NODE_ENV === "development" && statusCode >= 500 && { stack: err.stack }),
  });
};
