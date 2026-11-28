import { Router } from "express";
import { upload } from "../../middlewares/upload.js";
import { imagekit } from "../../config/imagekit.js";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { ApiError } from "../../utils/ApiError.js";

const router = Router();

// সব Upload Route শুধু Admin-এর জন্য
router.use(authenticate, authorize("admin"));

const ensureImageKit = () => {
  if (!imagekit) throw new ApiError(503, "Image upload is not configured on the server");
};

const safeFileName = (name) =>
  name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);

// 1. Single Image Upload (Category / Logo)
router.post("/single", upload.single("image"), async (req, res, next) => {
  try {
    ensureImageKit();
    if (!req.file) {
      return next(new ApiError(400, "Please upload an image file"));
    }

    const result = await imagekit.upload({
      file: req.file.buffer, // Multer memoryStorage থেকে আসা বাফার
      fileName: `mb-${Date.now()}-${safeFileName(req.file.originalname)}`,
      folder: "/moment-borka",
    });

    res.status(201).json({
      success: true,
      message: "Image uploaded to ImageKit successfully",
      data: {
        url: result.url,
        fileId: result.fileId,
      },
    });
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(502, "Image upload provider failed"));
  }
});

// 2. Multiple Images Upload (Product Gallery - max 5)
router.post("/multiple", upload.array("images", 5), async (req, res, next) => {
  try {
    ensureImageKit();
    if (!req.files || req.files.length === 0) {
      return next(new ApiError(400, "Please upload at least one image file"));
    }

    const uploadPromises = req.files.map((file) =>
      imagekit.upload({
        file: file.buffer,
        fileName: `mb-${Date.now()}-${safeFileName(file.originalname)}`,
        folder: "/moment-borka",
      })
    );

    const results = await Promise.all(uploadPromises);

    const uploadedImages = results.map((item) => ({
      url: item.url,
      fileId: item.fileId,
    }));

    res.status(201).json({
      success: true,
      message: "Images uploaded to ImageKit successfully",
      data: {
        images: uploadedImages,
        count: uploadedImages.length,
      },
    });
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(502, "Image upload provider failed"));
  }
});

export default router;