import mongoose from "mongoose";
import { Cart } from "./cart.model.js";
import { Product } from "../products/product.model.js";
import { ApiError } from "../../utils/ApiError.js";

// Helper: কার্টের আইটেমগুলো ফরম্যাট করা এবং ব্যাকএন্ড থেকে দাম হিসাব করা
const formatCartResponse = (cart) => {
  if (!cart) {
    return {
      items: [],
      totalItems: 0,
      subtotal: 0,
    };
  }

  let subtotal = 0;
  let totalItems = 0;

  const formattedItems = cart.items
    .filter((item) => item.product) // যদি কোনো প্রোডাক্ট ডিলিট হয়ে থাকে তবে বাদ দেবে
    .map((item) => {
      const product = item.product;
      const unitPrice =
        product.discountPrice !== null && product.discountPrice !== undefined
          ? product.discountPrice
          : product.price;
      const itemTotal = unitPrice * item.quantity;

      subtotal += itemTotal;
      totalItems += item.quantity;

      return {
        itemId: item._id,
        product: {
          id: product._id,
          name: product.name,
          slug: product.slug,
          image: product.images?.[0] || "",
          price: product.price,
          discountPrice: product.discountPrice,
          stock: product.stock,
          isActive: product.isActive,
        },
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        quantity: item.quantity,
        unitPrice,
        itemTotal,
      };
    });

  return {
    items: formattedItems,
    totalItems,
    subtotal,
  };
};

export const getUserCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate(
    "items.product",
    "name slug images price discountPrice stock isActive"
  );

  return formatCartResponse(cart);
};

export const addItemToCart = async (
  userId,
  { productId, quantity, selectedSize, selectedColor }
) => {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ApiError(404, "Product not found or unavailable");
  }

  if (product.sizes?.length && !product.sizes.includes(selectedSize || "")) {
    throw new ApiError(400, "Selected size is not available for this product");
  }
  if (product.colors?.length && !product.colors.includes(selectedColor || "")) {
    throw new ApiError(400, "Selected color is not available for this product");
  }

  let cart = await Cart.findOne({ user: userId });
  const alreadyInCart = cart
    ? cart.items
        .filter((item) => item.product.toString() === productId)
        .reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  if (alreadyInCart + quantity > product.stock) {
    throw new ApiError(400, `Only ${Math.max(0, product.stock - alreadyInCart)} additional item(s) available in stock`);
  }

  if (!cart) {
    cart = await Cart.create({
      user: userId,
      items: [{ product: productId, quantity, selectedSize, selectedColor }],
    });
  } else {
    // একই প্রোডাক্ট + একই সাইজ + একই কালার আগে থেকেই কার্টে আছে কি না চেক
    const existingItem = cart.items.find(
      (item) =>
        item.product.toString() === productId &&
        item.selectedSize === selectedSize &&
        item.selectedColor === selectedColor
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (product.stock < newQuantity) {
        throw new ApiError(400, `Only ${product.stock} item(s) available in stock`);
      }
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({ product: productId, quantity, selectedSize, selectedColor });
    }

    await cart.save();
  }

  await cart.populate("items.product", "name slug images price discountPrice stock isActive");
  return formatCartResponse(cart);
};

export const updateCartItemQuantity = async (userId, itemId, quantity) => {
  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    throw new ApiError(400, "Invalid cart item ID");
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new ApiError(404, "Cart item not found");
  }

  const product = await Product.findById(item.product);
  if (!product || !product.isActive) {
    throw new ApiError(404, "Product is no longer available");
  }

  if (product.stock < quantity) {
    throw new ApiError(400, `Only ${product.stock} item(s) available in stock`);
  }

  item.quantity = quantity;
  await cart.save();

  await cart.populate("items.product", "name slug images price discountPrice stock isActive");
  return formatCartResponse(cart);
};

export const removeCartItem = async (userId, itemId) => {
  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    throw new ApiError(400, "Invalid cart item ID");
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new ApiError(404, "Cart item not found");
  }

  item.deleteOne();
  await cart.save();

  await cart.populate("items.product", "name slug images price discountPrice stock isActive");
  return formatCartResponse(cart);
};

export const clearUserCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.items = [];
    await cart.save();
  }

  return {
    items: [],
    totalItems: 0,
    subtotal: 0,
  };
};