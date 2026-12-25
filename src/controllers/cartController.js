import mongoose from "mongoose";
import Cart from "../models/Cart.js";

const cleanCartItems = (items = []) => {
  if (!Array.isArray(items)) return [];
  return items
    .filter(
      (item) =>
        item &&
        item.productId &&
        mongoose.Types.ObjectId.isValid(item.productId) &&
        Number(item.quantity) >= 1
    )
    .map((item) => ({
      productId: item.productId,
      size: typeof item.size === "string" && item.size.trim() ? item.size.trim() : "M",
      quantity: Math.floor(Number(item.quantity)),
    }));
};

const filterPopulatedCart = (cart) => {
  if (!cart) return { items: [] };
  const validItems = (cart.items || []).filter((item) => item && item.productId);
  return {
    _id: cart._id,
    userId: cart.userId,
    items: validItems,
    updatedAt: cart.updatedAt,
  };
};

// Get user's cart
export const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ userId: req.userId }).populate("items.productId");

    if (!cart) {
      cart = await Cart.create({ userId: req.userId, items: [] });
    }

    res.status(200).json(filterPopulatedCart(cart));
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch cart", error: error.message });
  }
};

// Add or update items in cart
export const saveCart = async (req, res) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items)) {
      return res.status(400).json({ message: "Items must be an array" });
    }

    const sanitized = cleanCartItems(items);

    let cart = await Cart.findOne({ userId: req.userId });

    if (!cart) {
      cart = await Cart.create({ userId: req.userId, items: sanitized });
    } else {
      cart.items = sanitized;
      await cart.save();
    }

    const updatedCart = await Cart.findOne({ userId: req.userId }).populate("items.productId");
    res.status(200).json(filterPopulatedCart(updatedCart));
  } catch (error) {
    res.status(500).json({ message: "Failed to save cart", error: error.message });
  }
};

// Clear cart
export const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { userId: req.userId },
      { items: [] },
      { returnDocument: "after" }
    );
    res.status(200).json({ message: "Cart cleared successfully", cart });
  } catch (error) {
    res.status(500).json({ message: "Failed to clear cart", error: error.message });
  }
};
