import bcrypt from "bcryptjs";
import { User } from "../users/user.model.js";
import { Session } from "../sessions/session.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { env } from "../../config/env.js";
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  generateTokenFamily,
} from "../../utils/generateTokens.js";

const refreshTokenLifetimeMs = () => {
  const value = env.REFRESH_TOKEN_EXPIRES_IN || "7d";
  const match = /^([1-9]\d*)(s|m|h|d)$/.exec(value);
  if (!match) throw new Error("REFRESH_TOKEN_EXPIRES_IN must use s, m, h, or d (e.g. 7d)");
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return Number(match[1]) * units[match[2]];
};

export const registerCustomer = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: "customer",
    isActive: true,
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
};

export const createLoginSession = async (user, { userAgent, ipAddress }) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);
  const tokenFamily = generateTokenFamily();

  const expiresAt = new Date(Date.now() + refreshTokenLifetimeMs());

  await Session.create({
    user: user._id,
    refreshTokenHash,
    tokenFamily,
    expiresAt,
    userAgent,
    ipAddress,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    },
  };
};

export const refreshUserSession = async (
  refreshToken,
  { userAgent, ipAddress },
) => {
  if (!refreshToken) throw new ApiError(401, "Refresh token is required");

  const refreshTokenHash = hashToken(refreshToken);
  const existingSession = await Session.findOne({ refreshTokenHash });
  if (!existingSession) throw new ApiError(401, "Invalid refresh token");

  if (existingSession.revokedAt) {
    await Session.updateMany(
      { tokenFamily: existingSession.tokenFamily, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new ApiError(401, "Refresh token reuse detected. Please login again.");
  }

  const now = new Date();
  if (existingSession.expiresAt <= now) {
    throw new ApiError(401, "Refresh token has expired. Please login again.");
  }

  const user = await User.findById(existingSession.user);
  if (!user || !user.isActive) {
    await Session.updateMany(
      { tokenFamily: existingSession.tokenFamily, revokedAt: null },
      { $set: { revokedAt: now } },
    );
    throw new ApiError(401, "User account is inactive or no longer exists");
  }

  const newRefreshToken = generateRefreshToken();
  const newSession = await Session.create({
    user: user._id,
    refreshTokenHash: hashToken(newRefreshToken),
    tokenFamily: existingSession.tokenFamily,
    expiresAt: new Date(Date.now() + refreshTokenLifetimeMs()),
    userAgent,
    ipAddress,
  });

  // Atomic compare-and-swap prevents two simultaneous refreshes succeeding.
  const rotated = await Session.findOneAndUpdate(
    { _id: existingSession._id, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { revokedAt: now, replacedBy: newSession._id } },
    { new: true },
  );

  if (!rotated) {
    await Session.deleteOne({ _id: newSession._id });
    const latest = await Session.findById(existingSession._id).select("revokedAt");
    if (latest?.revokedAt) {
      await Session.updateMany(
        { tokenFamily: existingSession.tokenFamily, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
      throw new ApiError(401, "Refresh token reuse detected. Please login again.");
    }
    throw new ApiError(401, "Refresh token is no longer valid");
  }

  return {
    accessToken: generateAccessToken(user._id),
    refreshToken: newRefreshToken,
  };
};

export const logoutSession = async (refreshToken) => {
  if (!refreshToken) return;

  const refreshTokenHash = hashToken(refreshToken);

  await Session.findOneAndUpdate(
    { refreshTokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

export const logoutAllSessions = async (userId) => {
  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};
export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select("+passwordHash");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(400, "Current password is incorrect");
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  await user.save();

  // Security Rule: 
  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};