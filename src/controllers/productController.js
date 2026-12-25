import mongoose from "mongoose";
import Product from "../models/Product.js";

const DEFAULT_CATEGORIES = [
  "T-Shirts",
  "Shirts",
  "Jeans",
  "Trousers",
  "Jackets",
  "Hoodies",
  "Shoes",
  "Accessories",
];

const setNoStore = (res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
};

const toStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return undefined;
};

const buildProductUpdate = (body = {}) => {
  const $set = {};
  const $unset = {};

  if (body.title !== undefined) $set.title = String(body.title).trim();
  if (body.description !== undefined) $set.description = String(body.description).trim();
  if (body.category !== undefined) $set.category = String(body.category).trim();
  if (body.brand !== undefined) $set.brand = String(body.brand).trim() || "STYLIN";
  if (body.thumbnail !== undefined) $set.thumbnail = String(body.thumbnail).trim();
  if (body.sku !== undefined) $set.sku = String(body.sku).trim();

  if (body.price !== undefined && body.price !== "") {
    $set.price = Number(body.price);
  }

  if (body.originalPrice !== undefined) {
    if (body.originalPrice === null || body.originalPrice === "") {
      $unset.originalPrice = 1;
    } else {
      $set.originalPrice = Number(body.originalPrice);
    }
  }

  if (body.rating !== undefined && body.rating !== "") {
    $set.rating = Number(body.rating);
  }

  if (body.stock !== undefined && body.stock !== "") {
    $set.stock = Math.max(0, Math.floor(Number(body.stock)));
  }

  if (body.images !== undefined) {
    const imgs = toStringArray(body.images);
    if (imgs !== undefined) $set.images = imgs;
  }

  if (body.sizes !== undefined) {
    const sz = toStringArray(body.sizes);
    if (sz !== undefined && sz.length > 0) $set.sizes = sz;
  }

  if (body.colors !== undefined) {
    const cl = toStringArray(body.colors);
    if (cl !== undefined) $set.colors = cl;
  }

  if (body.isTrending !== undefined) $set.isTrending = Boolean(body.isTrending);
  if (body.isBestSeller !== undefined) $set.isBestSeller = Boolean(body.isBestSeller);
  if (body.isNewArrival !== undefined) $set.isNewArrival = Boolean(body.isNewArrival);

  const update = {};
  if (Object.keys($set).length > 0) update.$set = $set;
  if (Object.keys($unset).length > 0) update.$unset = $unset;
  return update;
};

const DEPARTMENT_GROUPS = {
  topwear: [
    "T-Shirts", "T-Shirt", "Tshirt", "Tshirts",
    "Shirts", "Shirt", "Polo",
    "Jackets", "Jacket", "Blazer", "Coat",
    "Hoodies", "Hoodie", "Sweatshirt", "Sweater", "Kurta",
    "Top Wear", "Topwear", "Tops",
  ],
  bottomwear: [
    "Jeans", "Jean", "Denim",
    "Trousers", "Trouser", "Pants", "Pant",
    "Chinos", "Chino", "Joggers", "Jogger",
    "Cargos", "Cargo", "Shorts",
    "Bottom Wear", "Bottomwear", "Bottoms",
  ],
  footwear: [
    "Shoes", "Shoe", "Footwear",
    "Sneakers", "Sneaker", "Boots", "Boot",
    "Loafers", "Loafer", "Sandals", "Sandal", "Slipper",
  ],
};

export const getProducts = async (req, res) => {
  try {
    setNoStore(res);
    const { category, group, search, sort, collection } = req.query;
    const filter = {};

    if (category && typeof category === "string" && category.toLowerCase() !== "all") {
      filter.category = new RegExp(
        `^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
    } else if (group && typeof group === "string") {
      const groupCats = DEPARTMENT_GROUPS[group.trim().toLowerCase()];
      if (groupCats) {
        filter.category = {
          $in: groupCats.map((c) => new RegExp(`^${c}$`, "i")),
        };
      }
    }

    if (search && String(search).trim()) {
      const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safe, "i");
      filter.$or = [
        { title: regex },
        { brand: regex },
        { category: regex },
        { description: regex },
      ];
    }

    if (collection === "trending") {
      filter.isTrending = true;
    } else if (collection === "bestsellers") {
      filter.isBestSeller = true;
    } else if (collection === "new-arrivals") {
      filter.isNewArrival = true;
    }

    let query = Product.find(filter);

    if (sort === "price-low") {
      query = query.sort({ price: 1 });
    } else if (sort === "price-high") {
      query = query.sort({ price: -1 });
    } else if (sort === "rating-high") {
      query = query.sort({ rating: -1 });
    } else if (sort === "name") {
      query = query.sort({ title: 1 });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    const products = await query;

    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

export const getCategories = async (req, res) => {
  try {
    setNoStore(res);
    const dbCategories = await Product.distinct("category");
    const seen = new Set(DEFAULT_CATEGORIES.map((c) => c.toLowerCase()));
    const merged = [...DEFAULT_CATEGORIES];

    for (const cat of dbCategories) {
      if (cat && !seen.has(String(cat).toLowerCase())) {
        seen.add(String(cat).toLowerCase());
        merged.push(cat);
      }
    }

    res.status(200).json(merged);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch categories",
      error: error.message,
    });
  }
};

export const createProduct = async (req, res) => {
  try {
    const update = buildProductUpdate(req.body);
    const payload = update.$set || {};

    const product = await Product.create(payload);

    setNoStore(res);
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({
      message: "Failed to create product",
      error: error.message,
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    setNoStore(res);
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(400).json({
      message: "Invalid product ID",
      error: error.message,
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    setNoStore(res);
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const update = buildProductUpdate(req.body);

    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        message: "No valid product fields provided to update",
      });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      update,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(400).json({
      message: "Failed to update product",
      error: error.message,
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    setNoStore(res);
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to delete product",
      error: error.message,
    });
  }
};
