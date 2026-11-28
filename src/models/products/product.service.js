import mongoose from "mongoose";
import { Product } from "./product.model.js";
import { Category } from "../categories/category.model.js";
import { ApiError } from "../../utils/ApiError.js";

const generateSlug = (name) => {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || `product-${Date.now()}`;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createProduct = async (data) => {
  if (!mongoose.Types.ObjectId.isValid(data.category)) {
    throw new ApiError(400, "Invalid category ID");
  }

  const categoryExists = await Category.findById(data.category);
  if (!categoryExists || !categoryExists.isActive) {
    throw new ApiError(404, "Selected category does not exist or is inactive");
  }

  const baseSlug = generateSlug(data.name);
  const existingSlug = await Product.findOne({ slug: baseSlug });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const existingSku = await Product.findOne({ sku: data.sku.toUpperCase() });
  if (existingSku) {
    throw new ApiError(409, "A product with this SKU already exists");
  }

  const product = await Product.create({
    ...data,
    slug,
    sku: data.sku.toUpperCase(),
  });

  return await product.populate("category", "name slug");
};

export const getProducts = async (query) => {
  const {
    search,
    category,
    featured,
    sort = "newest",
    page = 1,
    limit = 12,
  } = query;

  const filter = { isActive: true };

  if (search && search.trim()) {
    filter.name = { $regex: escapeRegex(search.trim()), $options: "i" };
  }

  if (category) {
    if (!mongoose.Types.ObjectId.isValid(category)) throw new ApiError(400, "Invalid category ID");
    filter.category = category;
  }

  if (featured === "true") {
    filter.isFeatured = true;
  }

  let sortOption = { createdAt: -1 };
  if (sort === "price_asc") sortOption = { price: 1 };
  if (sort === "price_desc") sortOption = { price: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const getProductById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await Product.findOne({ _id: id, isActive: true }).populate("category", "name slug");
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

export const getProductBySlug = async (slug) => {
  const product = await Product.findOne({
    slug: slug.toLowerCase(),
    isActive: true,
  }).populate("category", "name slug");

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

export const updateProduct = async (id, data) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (data.category) {
    if (!mongoose.Types.ObjectId.isValid(data.category)) {
      throw new ApiError(400, "Invalid category ID");
    }
    const categoryExists = await Category.findById(data.category);
    if (!categoryExists || !categoryExists.isActive) {
      throw new ApiError(404, "Selected category does not exist or is inactive");
    }
  }

  if (data.sku && data.sku.toUpperCase() !== product.sku) {
    const duplicateSku = await Product.findOne({
      _id: { $ne: id },
      sku: data.sku.toUpperCase(),
    });
    if (duplicateSku) {
      throw new ApiError(409, "Another product with this SKU already exists");
    }
    data.sku = data.sku.toUpperCase();
  }

  const effectivePrice = data.price !== undefined ? data.price : product.price;
  const effectiveDiscount =
    data.discountPrice !== undefined ? data.discountPrice : product.discountPrice;

  if (effectiveDiscount !== null && effectiveDiscount >= effectivePrice) {
    throw new ApiError(400, "Discount price must be less than regular price");
  }

  Object.assign(product, data);
  await product.save();

  return await product.populate("category", "name slug");
};

export const deleteProduct = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid product ID");
  }

  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};