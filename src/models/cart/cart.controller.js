import { addToCartSchema, updateCartItemSchema } from "./cart.validator.js";
import * as cartService from "./cart.service.js";
import { ApiError } from "../../utils/ApiError.js";

export const getCart = async (req, res, next) => {
  try {
    const cart = await cartService.getUserCart(req.user._id);

    res.status(200).json({
      success: true,
      data: { cart },
    });
  } catch (error) {
    next(error);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const parsed = addToCartSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const cart = await cartService.addItemToCart(req.user._id, parsed.data);

    res.status(200).json({
      success: true,
      message: "Item added to cart successfully",
      data: { cart },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const parsed = updateCartItemSchema.safeParse(req.body);

    if (!parsed.success) {
      const formattedErrors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    const cart = await cartService.updateCartItemQuantity(
      req.user._id,
      req.params.itemId,
      parsed.data.quantity
    );

    res.status(200).json({
      success: true,
      message: "Cart item updated successfully",
      data: { cart },
    });
  } catch (error) {
    next(error);
  }
};

export const removeCartItem = async (req, res, next) => {
  try {
    const cart = await cartService.removeCartItem(req.user._id, req.params.itemId);

    res.status(200).json({
      success: true,
      message: "Item removed from cart",
      data: { cart },
    });
  } catch (error) {
    next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const cart = await cartService.clearUserCart(req.user._id);

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: { cart },
    });
  } catch (error) {
    next(error);
  }
};