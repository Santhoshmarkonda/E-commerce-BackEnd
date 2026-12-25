import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import mongoose from "mongoose";
import { normalizeRole, ROLES } from "../utils/roles.js";

const STRICT_ROLES = [ROLES.CUSTOMER, ROLES.STAFF, ROLES.ADMIN];

export const getDashboardStats = async (req, res) => {
  try {
    const [products, orders, totalUsers] = await Promise.all([
      Product.find().select("title category price stock rating"),
      Order.find().populate("userId", "name email").sort({ createdAt: -1 }),
      User.countDocuments(),
    ]);

    const totalProducts = products.length;
    const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= 5);
    const outOfStockProducts = products.filter((p) => p.stock === 0);

    const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const pendingOrders = orders.filter(
      (o) => o.status === "PLACED" || o.status === "PROCESSING"
    ).length;

    const statusCounts = {
      PLACED: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };
    const categorySalesMap = {};

    for (const order of orders) {
      if (statusCounts[order.status] !== undefined) {
        statusCounts[order.status] += 1;
      }
      if (order.status !== "CANCELLED") {
        for (const item of order.items || []) {
          const cat = item.category || "Other";
          categorySalesMap[cat] =
            (categorySalesMap[cat] || 0) + item.price * item.quantity;
        }
      }
    }

    const categorySales = Object.entries(categorySalesMap)
      .map(([category, revenue]) => ({
        category,
        revenue: Number(revenue.toFixed(2)),
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const inventoryByCategoryMap = {};
    for (const p of products) {
      const cat = p.category || "Other";
      if (!inventoryByCategoryMap[cat]) {
        inventoryByCategoryMap[cat] = { category: cat, count: 0, stock: 0 };
      }
      inventoryByCategoryMap[cat].count += 1;
      inventoryByCategoryMap[cat].stock += p.stock || 0;
    }

    res.status(200).json({
      summary: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalOrders: orders.length,
        pendingOrders,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalUsers,
      },
      statusCounts,
      categorySales,
      inventoryByCategory: Object.values(inventoryByCategoryMap),
      lowStockProducts: lowStockProducts.slice(0, 10),
      recentOrders: orders.slice(0, 8),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch dashboard stats", error: error.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    const formatted = users.map((u) => ({
      _id: u._id,
      id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone || "",
      role: normalizeRole(u.role),
      createdAt: u.createdAt,
    }));
    res.status(200).json({ users: formatted });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const rawRole = typeof req.body?.role === "string" ? req.body.role.trim().toUpperCase() : "";

    if (!STRICT_ROLES.includes(rawRole)) {
      return res.status(400).json({
        message: "Role must be CUSTOMER, STAFF, or ADMIN",
      });
    }

    if (String(req.params.id) === String(req.userId) && rawRole !== ROLES.ADMIN) {
      return res.status(400).json({
        message: "You cannot remove your own ADMIN access",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: rawRole },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "User role updated",
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: normalizeRole(user.role),
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.status(400).json({ message: "Failed to update user role", error: error.message });
  }
};
