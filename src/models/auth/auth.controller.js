
import passport from "passport";

import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} from "./auth.validator.js";

import { ApiError } from "../../utils/ApiError.js";
import { env } from "../../config/env.js";

import {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
} from "../../utils/cookieOptions.js";

import {
  registerCustomer,
  createLoginSession,
  refreshUserSession,
  logoutSession,
  logoutAllSessions,
  changeUserPassword,
} from "./auth.service.js";

// ==========================================
// Helper: Format Zod Validation Errors
// ==========================================

const validateRequest = (schema, data) => {
  const parsed = schema.safeParse(data);

  if (!parsed.success) {
    const formattedErrors = parsed.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    throw new ApiError(400, "Validation failed", formattedErrors);
  }

  return parsed.data;
};

// ==========================================
// Helper: Clear Refresh Token Cookie
// ==========================================

const assertTrustedOrigin = (req) => {
  const origin = req.get("origin");
  if (origin && origin !== new URL(env.CLIENT_URL).origin) {
    throw new ApiError(403, "Untrusted request origin");
  }
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: refreshCookieOptions.httpOnly,
    secure: refreshCookieOptions.secure,
    sameSite: refreshCookieOptions.sameSite,
    path: refreshCookieOptions.path,
  });
};

// ==========================================
// REGISTER
// ==========================================

export const register = async (req, res, next) => {
  try {
    const validatedData = validateRequest(registerSchema, req.body);

    const user = await registerCustomer(validatedData);

    return res.status(201).json({
      success: true,
      message: "Customer registered successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// LOGIN
// ==========================================

export const login = (req, res, next) => {
  try {
    const validatedData = validateRequest(loginSchema, req.body);

    // Passport Local Strategy reads req.body
    req.body = validatedData;

    passport.authenticate(
      "local",
      { session: false },
      async (err, user, info) => {
        try {
          if (err) {
            return next(err);
          }

          if (!user) {
            return next(
              new ApiError(
                401,
                info?.message || "Invalid email or password"
              )
            );
          }

          const { accessToken, refreshToken, user: safeUser } =
            await createLoginSession(user, {
              userAgent: req.get("user-agent") || "",
              ipAddress: req.ip || "",
            });

          res.cookie(
            REFRESH_COOKIE_NAME,
            refreshToken,
            refreshCookieOptions
          );

          return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
              accessToken,
              user: safeUser,
            },
          });
        } catch (error) {
          return next(error);
        }
      }
    )(req, res, next);
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// GET CURRENT USER
// ==========================================

export const getMe = (req, res) => {
  const user = req.user;

  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      },
    },
  });
};

// ==========================================
// REFRESH ACCESS TOKEN
// ==========================================

export const refresh = async (req, res, next) => {
  try {
    assertTrustedOrigin(req);
    const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (!incomingRefreshToken) {
      throw new ApiError(401, "Refresh token is required");
    }

    const { accessToken, refreshToken } = await refreshUserSession(
      incomingRefreshToken,
      {
        userAgent: req.get("user-agent") || "",
        ipAddress: req.ip || "",
      }
    );

    res.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      refreshCookieOptions
    );

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully",
      data: {
        accessToken,
      },
    });
  } catch (error) {
    clearRefreshCookie(res);
    return next(error);
  }
};

// ==========================================
// LOGOUT CURRENT SESSION
// ==========================================

export const logout = async (req, res, next) => {
  try {
    assertTrustedOrigin(req);
    const incomingRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (incomingRefreshToken) {
      await logoutSession(incomingRefreshToken);
    }

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// LOGOUT ALL SESSIONS
// ==========================================

export const logoutAll = async (req, res, next) => {
  try {
    await logoutAllSessions(req.user._id);

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out from all devices successfully",
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// CHANGE PASSWORD
// ==========================================

export const changePassword = async (req, res, next) => {
  try {
    const validatedData = validateRequest(
      changePasswordSchema,
      req.body
    );

    await changeUserPassword(req.user._id, validatedData);

    // Clear current refresh token cookie
    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please login again.",
    });
  } catch (error) {
    return next(error);
  }
};
