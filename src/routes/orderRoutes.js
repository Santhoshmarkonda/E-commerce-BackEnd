import express from "express";
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { requireRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, createOrder);
router.get("/mine", authMiddleware, getMyOrders);

// Operational routes for Staff & Admin
router.get("/", authMiddleware, requireRoles("STAFF", "ADMIN"), getAllOrders);
router.put("/:id/status", authMiddleware, requireRoles("STAFF", "ADMIN"), updateOrderStatus);

export default router;
