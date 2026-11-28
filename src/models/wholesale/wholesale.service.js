import mongoose from "mongoose";
import { Wholesale } from "./wholesale.model.js";
import { ApiError } from "../../utils/ApiError.js";

export const createInquiry = async (data) => {
  return await Wholesale.create(data);
};

export const getAllInquiries = async (query) => {
  const { status, page = 1, limit = 20 } = query;
  const filter = {};

  if (status) {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [inquiries, total] = await Promise.all([
    Wholesale.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Wholesale.countDocuments(filter),
  ]);

  return {
    inquiries,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const updateInquiryStatus = async (id, { status, adminNote }) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid inquiry ID");
  }

  const inquiry = await Wholesale.findById(id);
  if (!inquiry) {
    throw new ApiError(404, "Wholesale inquiry not found");
  }

  inquiry.status = status;
  if (adminNote !== undefined) {
    inquiry.adminNote = adminNote;
  }

  await inquiry.save();
  return inquiry;
};

export const deleteInquiry = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid inquiry ID");
  }

  const inquiry = await Wholesale.findByIdAndDelete(id);
  if (!inquiry) {
    throw new ApiError(404, "Wholesale inquiry not found");
  }

  return inquiry;
};