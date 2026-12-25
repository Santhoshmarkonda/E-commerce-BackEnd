import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";

export const getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate("wishlist");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const items = (user.wishlist || []).filter(Boolean);
    res.status(200).json({ items });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch wishlist", error: error.message });
  }
};

export const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $addToSet: { wishlist: productId } },
      { returnDocument: "after" }
    ).populate("wishlist");

    res.status(200).json({
      message: "Added to wishlist",
      items: (user?.wishlist || []).filter(Boolean),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update wishlist", error: error.message });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $pull: { wishlist: productId } },
      { returnDocument: "after" }
    ).populate("wishlist");

    res.status(200).json({
      message: "Removed from wishlist",
      items: (user?.wishlist || []).filter(Boolean),
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to remove from wishlist", error: error.message });
  }
};
