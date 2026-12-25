import express from "express";

import {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { requireRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

// Public product endpoints
router.get("/", getProducts);
router.get("/categories", getCategories);
router.get("/:id", getProductById);

// Staff & Admin can create/update products & inventory
router.post("/", authMiddleware, requireRoles("STAFF", "ADMIN"), createProduct);
router.put("/:id", authMiddleware, requireRoles("STAFF", "ADMIN"), updateProduct);
router.patch("/:id", authMiddleware, requireRoles("STAFF", "ADMIN"), updateProduct);

// Admin only can delete products
router.delete("/:id", authMiddleware, adminMiddleware, deleteProduct);

export default router;
