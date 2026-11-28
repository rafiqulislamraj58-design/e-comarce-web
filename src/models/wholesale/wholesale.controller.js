import {
  createWholesaleSchema,
  updateWholesaleStatusSchema,
} from "./wholesale.validator.js";
import * as wholesaleService from "./wholesale.service.js";
import { ApiError } from "../../utils/ApiError.js";

export const createInquiry = async (req, res, next) => {
  try {
    const parsed = createWholesaleSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const inquiry = await wholesaleService.createInquiry(parsed.data);

    res.status(201).json({
      success: true,
      message: "Wholesale inquiry submitted successfully",
      data: { inquiry },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllInquiries = async (req, res, next) => {
  try {
    const result = await wholesaleService.getAllInquiries(req.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateInquiryStatus = async (req, res, next) => {
  try {
    const parsed = updateWholesaleStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const inquiry = await wholesaleService.updateInquiryStatus(
      req.params.id,
      parsed.data
    );

    res.status(200).json({
      success: true,
      message: `Inquiry status updated to ${inquiry.status}`,
      data: { inquiry },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteInquiry = async (req, res, next) => {
  try {
    await wholesaleService.deleteInquiry(req.params.id);

    res.status(200).json({
      success: true,
      message: "Wholesale inquiry deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};