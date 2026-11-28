import { submitPaymentSchema } from "./payment.validator.js";
import * as paymentService from "./payment.service.js";
import { ApiError } from "../../utils/ApiError.js";

export const submitPayment = async (req, res, next) => {
  try {
    const parsed = submitPaymentSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const payment = await paymentService.submitPayment(req.user._id, parsed.data);

    res.status(201).json({
      success: true,
      message: "Payment submitted for verification",
      data: { payment },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await paymentService.getMyPayments(req.user._id);

    res.status(200).json({
      success: true,
      count: payments.length,
      data: { payments },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllPaymentsForAdmin = async (req, res, next) => {
  try {
    const result = await paymentService.getAllPaymentsForAdmin(req.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const payment = await paymentService.verifyPayment(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: "Payment verified and marked as Paid",
      data: { payment },
    });
  } catch (error) {
    next(error);
  }
};

export const rejectPayment = async (req, res, next) => {
  try {
    const payment = await paymentService.rejectPayment(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: "Payment rejected",
      data: { payment },
    });
  } catch (error) {
    next(error);
  }
};