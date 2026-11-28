import mongoose from "mongoose";
import { Category } from "./category.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { Product } from "../products/product.model.js";

const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || `category-${Date.now()}`;
};

export const createCategory = async (data) => {
  const slug = generateSlug(data.name);

  const existing = await Category.findOne({
    $or: [{ name: data.name }, { slug }],
  });

  if (existing) {
    throw new ApiError(409, "A category with this name already exists");
  }

  const category = await Category.create({
    ...data,
    slug,
  });

  return category;
};

export const getAllCategories = async ({ includeInactive = false } = {}) => {
  const filter = includeInactive ? {} : { isActive: true };
  return await Category.find(filter).sort({ createdAt: -1 });
};

export const getCategoryById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid category ID");
  }

  const category = await Category.findOne({ _id: id, isActive: true });
  if (!category) throw new ApiError(404, "Category not found");
  return category;
};

export const updateCategory = async (id, data) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid category ID");
  }

  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  if (data.name && data.name !== category.name) {
    const newSlug = generateSlug(data.name);
    const duplicate = await Category.findOne({
      _id: { $ne: id },
      $or: [{ name: data.name }, { slug: newSlug }],
    });

    if (duplicate) {
      throw new ApiError(409, "Another category with this name already exists");
    }

    category.name = data.name;
    category.slug = newSlug;
  }

  if (data.description !== undefined) category.description = data.description;
  if (data.image !== undefined) category.image = data.image;
  if (data.isActive !== undefined) category.isActive = data.isActive;

  await category.save();
  return category;
};

export const deleteCategory = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid category ID");
  }

  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, "Category not found");

  const linkedProducts = await Product.countDocuments({ category: id });
  if (linkedProducts > 0) {
    throw new ApiError(409, "This category is used by products. Deactivate it instead of deleting.");
  }

  await category.deleteOne();
  return category;
};