import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/users/user.model.js";
import { ApiError } from "../utils/ApiError.js";

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new ApiError(401, "Access token is required"));
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
    } catch (err) {
      return next(new ApiError(401, "Invalid or expired access token"));
    }

    if (decoded.type !== "access" || !decoded.sub) {
      return next(new ApiError(401, "Invalid token type"));
    }

    // ডাটাবেস থেকে ইউজার ও বর্তমান রোল যাচাই করা হচ্ছে
    const user = await User.findById(decoded.sub);

    if (!user) {
      return next(new ApiError(401, "User no longer exists"));
    }

    if (!user.isActive) {
      return next(new ApiError(403, "Your account has been disabled"));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};