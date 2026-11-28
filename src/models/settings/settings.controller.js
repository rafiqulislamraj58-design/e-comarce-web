import { updateSettingsSchema } from "./settings.validator.js";
import * as settingsService from "./settings.service.js";
import { ApiError } from "../../utils/ApiError.js";

export const getSettings = async (req, res, next) => {
  try {
    const settings = await settingsService.getSettings();

    res.status(200).json({
      success: true,
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const parsed = updateSettingsSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const settings = await settingsService.updateSettings(parsed.data);

    res.status(200).json({
      success: true,
      message: "Store settings updated successfully",
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};