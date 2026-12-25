import crypto from "crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Cart from "../models/Cart.js";

const VALID_STATUSES = ["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

const generateOrderNumber = () => {
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  const stamp = Date.now().toString().slice(-6);
  return `ST-${stamp}-${rand}`;
};

const rollbackStock = async (reservedItems) => {
  for (const item of reservedItems) {
    try {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    } catch (err) {
      console.error("Failed to restore stock for", item.productId, err.message);
    }
  }
};

export const createOrder = async (req, res) => {
  const reservedItems = [];
  try {
    const { items, shippingAddress, paymentMethod = "COD" } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Your bag is empty" });
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.postalCode
    ) {
      return res.status(400).json({ message: "Complete shipping address is required" });
    }

    const orderItems = [];
    let subtotal = 0;

    for (const rawItem of items) {
      const qty = Math.floor(Number(rawItem?.quantity));
      if (
        !rawItem?.productId ||
        !mongoose.Types.ObjectId.isValid(rawItem.productId) ||
        !Number.isFinite(qty) ||
        qty < 1
      ) {
        await rollbackStock(reservedItems);
        return res.status(400).json({ message: "Invalid item in order" });
      }

      // Atomically decrement stock only if sufficient inventory is available
      const product = await Product.findOneAndUpdate(
        { _id: rawItem.productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { returnDocument: "after" }
      );

      if (!product) {
        await rollbackStock(reservedItems);
        const existing = await Product.findById(rawItem.productId).select("title stock");
        if (!existing) {
          return res.status(404).json({
            message: "One of the products in your bag no longer exists",
          });
        }
        return res.status(400).json({
          message: `Insufficient stock for ${existing.title} (${existing.stock} left)`,
        });
      }

      reservedItems.push({ productId: product._id, quantity: qty });

      const linePrice = Number(product.price);
      subtotal += linePrice * qty;

      orderItems.push({
        productId: product._id,
        title: product.title,
        brand: product.brand || "STYLIN",
        category: product.category || "",
        thumbnail: product.thumbnail || "",
        size: rawItem.size || (product.sizes && product.sizes[0]) || "M",
        price: linePrice,
        quantity: qty,
      });
    }

    const shippingFee = 0;
    const total = Number((subtotal + shippingFee).toFixed(2));

    const allowedPayments = ["COD", "CARD", "UPI"];
    const safePayment = allowedPayments.includes(paymentMethod) ? paymentMethod : "COD";

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      userId: req.userId,
      items: orderItems,
      shippingAddress: {
        fullName: String(shippingAddress.fullName).trim(),
        phone: String(shippingAddress.phone).trim(),
        street: String(shippingAddress.street).trim(),
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state).trim(),
        postalCode: String(shippingAddress.postalCode).trim(),
        country: String(shippingAddress.country || "India").trim(),
      },
      paymentMethod: safePayment,
      subtotal: Number(subtotal.toFixed(2)),
      shippingFee,
      total,
      status: "PLACED",
    });

    // Clear user's cart
    await Cart.findOneAndUpdate({ userId: req.userId }, { items: [] });

    res.status(201).json({
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    await rollbackStock(reservedItems);
    res.status(500).json({ message: "Failed to place order", error: error.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.status(200).json({ orders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("userId", "name email role")
      .sort({ createdAt: -1 });
    res.status(200).json({ orders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const existingOrder = await Order.findById(req.params.id);
    if (!existingOrder) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (existingOrder.status === "CANCELLED" && status !== "CANCELLED") {
      return res.status(400).json({
        message: "Cancelled orders cannot be reopened",
      });
    }

    const shouldRestoreStock =
      existingOrder.status !== "CANCELLED" && status === "CANCELLED";

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: "after", runValidators: true }
    ).populate("userId", "name email role");

    if (shouldRestoreStock && Array.isArray(existingOrder.items)) {
      await rollbackStock(existingOrder.items);
    }

    res.status(200).json({
      message: "Order status updated",
      order,
    });
  } catch (error) {
    res.status(400).json({ message: "Failed to update order status", error: error.message });
  }
};
