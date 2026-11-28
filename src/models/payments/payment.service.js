import mongoose from "mongoose";
import { Payment } from "./payment.model.js";
import { Order } from "../orders/order.model.js";
import { ApiError } from "../../utils/ApiError.js";

export const submitPayment = async (userId, data) => {
  if (!mongoose.Types.ObjectId.isValid(data.orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const order = await Order.findById(data.orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  // কাস্টমার শুধু নিজের অর্ডারের পেমেন্ট সাবমিট করতে পারবে
  if (order.user.toString() !== userId.toString()) {
    throw new ApiError(403, "You are not authorized to submit payment for this order");
  }

  if (order.orderStatus === "Cancelled") {
    throw new ApiError(400, "Cannot submit payment for a cancelled order");
  }

  if (order.paymentStatus === "Paid") {
    throw new ApiError(400, "This order is already paid");
  }
  if (order.paymentMethod !== data.method) {
    throw new ApiError(400, "Payment method does not match the order payment method");
  }
  if (order.paymentMethod === "COD") {
    throw new ApiError(400, "Cash on Delivery orders do not require manual payment submission");
  }
  if (Number(data.amount) !== Number(order.totalAmount)) {
    throw new ApiError(400, "Submitted amount does not match the order total");
  }
  const existingPendingPayment = await Payment.findOne({
    order: order._id,
    status: "Pending Verification",
  });
  if (existingPendingPayment) {
    throw new ApiError(409, "A payment for this order is already awaiting verification");
  }

  const normalizedTrxId = data.transactionId.trim().toUpperCase();
  const duplicateTrx = await Payment.findOne({ transactionId: normalizedTrxId });
  if (duplicateTrx) {
    throw new ApiError(409, "This Transaction ID has already been submitted");
  }

  const payment = await Payment.create({
    order: order._id,
    user: userId,
    method: data.method,
    senderNumber: data.senderNumber,
    transactionId: normalizedTrxId,
    amount: order.totalAmount,
    status: "Pending Verification",
  });

  // অর্ডারের paymentStatus আপডেট করে দেওয়া
  order.paymentStatus = "Pending Verification";
  await order.save();

  return payment;
};

export const getMyPayments = async (userId) => {
  return await Payment.find({ user: userId })
    .populate("order", "orderNumber totalAmount orderStatus paymentStatus")
    .sort({ createdAt: -1 });
};

export const getAllPaymentsForAdmin = async (query) => {
  const { status, page = 1, limit = 20 } = query;
  const filter = {};

  if (status) {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate("user", "name email")
      .populate("order", "orderNumber totalAmount orderStatus paymentStatus")
      .populate("verifiedBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Payment.countDocuments(filter),
  ]);

  return {
    payments,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const verifyPayment = async (paymentId, adminId) => {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID");
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, "Payment record not found");
  }

  // Critical Business Rule: Duplicate Payment Verification হবে না
  if (payment.status === "Paid") {
    throw new ApiError(400, "This payment has already been verified");
  }

  if (payment.status === "Rejected") {
    throw new ApiError(400, "Cannot verify a rejected payment");
  }

  const order = await Order.findById(payment.order);
  if (!order || order.orderStatus === "Cancelled") {
    throw new ApiError(400, "Cannot verify payment for a missing or cancelled order");
  }
  if (Number(payment.amount) !== Number(order.totalAmount)) {
    throw new ApiError(409, "Payment amount no longer matches the order total");
  }

  const verified = await Payment.findOneAndUpdate(
    { _id: payment._id, status: "Pending Verification" },
    {
      $set: {
        status: "Paid",
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
    },
    { new: true },
  );
  if (!verified) throw new ApiError(409, "Payment status changed by another request");

  await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: "Pending Verification" },
    { $set: { paymentStatus: "Paid" } },
  );

  return verified;
};

export const rejectPayment = async (paymentId, adminId) => {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID");
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, "Payment record not found");
  }

  if (payment.status === "Paid") {
    throw new ApiError(400, "Cannot reject an already verified payment");
  }

  if (payment.status === "Rejected") {
    throw new ApiError(400, "This payment is already rejected");
  }

  const rejected = await Payment.findOneAndUpdate(
    { _id: payment._id, status: "Pending Verification" },
    {
      $set: {
        status: "Rejected",
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
    },
    { new: true },
  );
  if (!rejected) throw new ApiError(409, "Payment status changed by another request");

  await Order.findOneAndUpdate(
    { _id: payment.order, paymentStatus: "Pending Verification" },
    { $set: { paymentStatus: "Rejected" } },
  );

  return rejected;
};