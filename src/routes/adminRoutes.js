import express from "express";
import {
  getDashboardStats,
  getUsers,
  updateUserRole,
} from "../controllers/adminController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware, { requireRoles } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/stats", authMiddleware, requireRoles("STAFF", "ADMIN"), getDashboardStats);
router.get("/users", authMiddleware, adminMiddleware, getUsers);
router.put("/users/:id/role", authMiddleware, adminMiddleware, updateUserRole);

export default router;
