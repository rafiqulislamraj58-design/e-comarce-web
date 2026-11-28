import { createOrderSchema, updateOrderStatusSchema } from "./order.validator.js";
import * as orderService from "./order.service.js";
import { ApiError } from "../../utils/ApiError.js";

export const createOrder = async (req, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const order = await orderService.createOrderFromCart(req.user._id, parsed.data);

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await orderService.getMyOrders(req.user._id);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: { orders },
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomerOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getCustomerOrderById(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllOrdersForAdmin = async (req, res, next) => {
  try {
    const result = await orderService.getAllOrdersForAdmin(req.query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getAdminOrderById(req.params.id);

    res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const parsed = updateOrderStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const order = await orderService.updateOrderStatus(
      req.params.id,
      parsed.data.orderStatus
    );

    res.status(200).json({
      success: true,
      message: `Order status updated to ${order.orderStatus}`,
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};