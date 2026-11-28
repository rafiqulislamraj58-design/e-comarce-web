import mongoose from "mongoose";
import { Order } from "./order.model.js";
import { Cart } from "../cart/cart.model.js";
import { Product } from "../products/product.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { Settings } from "../settings/settings.model.js";

const generateOrderNumber = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(100 + Math.random() * 900);
  return `MB-${timestamp}-${random}`;
};

export const createOrderFromCart = async (userId, data) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart || cart.items.length === 0) throw new ApiError(400, "Your cart is empty");

  const orderItems = [];
  let subtotal = 0;

  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      throw new ApiError(400, "One or more products in your cart are unavailable");
    }
    if (product.stock < item.quantity) {
      throw new ApiError(400, `Insufficient stock for "${product.name}". Only ${product.stock} left.`);
    }

    const unitPrice = product.discountPrice != null ? product.discountPrice : product.price;
    subtotal += unitPrice * item.quantity;
    orderItems.push({
      product: product._id,
      productName: product.name,
      productImage: product.images?.[0] || "",
      price: unitPrice,
      quantity: item.quantity,
      selectedSize: item.selectedSize || "",
      selectedColor: item.selectedColor || "",
    });
  }

  const settings = await Settings.findOne().lean();
  const isInsideDhaka = data.district.trim().toLowerCase() === "dhaka";
  const configuredDeliveryCharge = settings?.deliveryCharge;
  const freeDeliveryThreshold = settings?.freeDeliveryThreshold;
  const deliveryCharge =
    freeDeliveryThreshold != null && subtotal >= freeDeliveryThreshold
      ? 0
      : configuredDeliveryCharge != null
        ? configuredDeliveryCharge
        : isInsideDhaka
          ? (settings?.insideDhakaDeliveryCharge ?? 60)
          : (settings?.outsideDhakaDeliveryCharge ?? 120);
  const discount = 0;
  const totalAmount = subtotal + deliveryCharge - discount;

  const deductedItems = [];
  let createdOrder = null;

  try {
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true },
      );
      if (!updated) throw new ApiError(409, `Insufficient stock for "${item.productName}"`);
      deductedItems.push(item);
    }

    createdOrder = await Order.create({
      orderNumber: generateOrderNumber(),
      user: userId,
      customerName: data.customerName,
      phone: data.phone,
      deliveryAddress: data.deliveryAddress,
      district: data.district,
      upazila: data.upazila,
      items: orderItems,
      subtotal,
      deliveryCharge,
      discount,
      totalAmount,
      paymentMethod: data.paymentMethod,
      paymentStatus: "Unpaid",
      orderStatus: "Pending",
      customerNote: data.customerNote || "",
    });

    cart.items = [];
    await cart.save();
    return createdOrder;
  } catch (error) {
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id }).catch(() => {});
    await Promise.all(
      deductedItems.map((item) =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }),
      ),
    );
    throw error;
  }
};

export const getMyOrders = async (userId) => {
  return await Order.find({ user: userId }).sort({ createdAt: -1 });
};

export const getCustomerOrderById = async (orderId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // Security Rule: কাস্টমার শুধু নিজের অর্ডার দেখতে পারবে
  if (order.user.toString() !== userId.toString()) {
    throw new ApiError(403, "You are not authorized to view this order");
  }

  return order;
};

export const getAllOrdersForAdmin = async (query) => {
  const { status, search, page = 1, limit = 20 } = query;
  const filter = {};

  if (status) {
    filter.orderStatus = status;
  }

  if (search && search.trim()) {
    filter.$or = [
      { orderNumber: { $regex: search.trim(), $options: "i" } },
      { customerName: { $regex: search.trim(), $options: "i" } },
      { phone: { $regex: search.trim(), $options: "i" } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const getAdminOrderById = async (orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const order = await Order.findById(orderId).populate("user", "name email phone");
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  return order;
};

export const updateOrderStatus = async (orderId, newStatus) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new ApiError(400, "Invalid order ID");

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");
  if (order.orderStatus === "Cancelled") {
    throw new ApiError(400, "Cannot update status of an already cancelled order");
  }
  if (order.orderStatus === "Delivered") {
    throw new ApiError(400, "Cannot change status of an already delivered order");
  }

  const previousStatus = order.orderStatus;
  const updated = await Order.findOneAndUpdate(
    { _id: orderId, orderStatus: previousStatus },
    { $set: { orderStatus: newStatus } },
    { new: true },
  );
  if (!updated) throw new ApiError(409, "Order status changed by another request");

  if (newStatus === "Cancelled") {
    await Promise.all(
      updated.items.map((item) =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }),
      ),
    );
  }
  return updated;
};
