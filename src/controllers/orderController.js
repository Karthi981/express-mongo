import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

export async function checkout(req, res) {
  const idempotencyKey = req.get("Idempotency-Key");

  if (!idempotencyKey || idempotencyKey.length > 128) {
    return res.status(400).json({ message: "A valid Idempotency-Key is required" });
  }

  const existing = await Order.findOne({
    user: req.user.id,
    idempotencyKey
  }).lean();

  if (existing) return res.json({ message: "Order already created", order: existing });

  const session = await mongoose.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user.id }).session(session);

      if (!cart || cart.items.length === 0) {
        const error = new Error("Cart is empty");
        error.statusCode = 400;
        throw error;
      }

      const orderItems = [];
      let totalPaise = 0;

      for (const item of cart.items) {
        const product = await Product.findOne({
          _id: item.product,
          isActive: true
        }).session(session);

        if (!product) {
          const error = new Error("A product in your cart is unavailable");
          error.statusCode = 409;
          throw error;
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            isActive: true,
            stock: { $gte: item.quantity }
          },
          { $inc: { stock: -item.quantity } },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          const error = new Error(`Insufficient stock for ${product.name}`);
          error.statusCode = 409;
          throw error;
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          pricePaise: product.pricePaise,
          quantity: item.quantity
        });

        totalPaise += product.pricePaise * item.quantity;
      }

      const [order] = await Order.create([{
        user: req.user.id,
        items: orderItems,
        totalPaise,
        status: "PENDING",
        idempotencyKey
      }], { session });

      createdOrder = order;

      await Cart.updateOne(
        { user: req.user.id },
        { $set: { items: [] } },
        { session }
      );
    });

    return res.status(201).json({
      message: "Order created",
      order: createdOrder
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicate = await Order.findOne({
        user: req.user.id,
        idempotencyKey
      }).lean();

      if (duplicate) return res.json({ message: "Order already created", order: duplicate });
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

export async function myOrders(req, res) {
  const orders = await Order.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
    { $sort: { createdAt: -1 } },
    {
      $lookup: {
        from: "products",
        localField: "items.product",
        foreignField: "_id",
        as: "currentProducts"
      }
    },
    {
      $project: {
        totalPaise: 1,
        status: 1,
        createdAt: 1,
        items: 1,
        currentProducts: {
          $map: {
            input: "$currentProducts",
            as: "product",
            in: {
              _id: "$$product._id",
              currentName: "$$product.name",
              currentPricePaise: "$$product.pricePaise"
            }
          }
        }
      }
    }
  ]);

  res.json({ orders });
}

export async function salesSummary(req, res) {
  const from = req.query.from ? new Date(req.query.from) : new Date("2000-01-01");
  const to = req.query.to ? new Date(req.query.to) : new Date();

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return res.status(400).json({ message: "Invalid date range" });
  }

  const summary = await Order.aggregate([
    {
      $match: {
        status: { $in: ["CONFIRMED", "SHIPPED", "DELIVERED"] },
        createdAt: { $gte: from, $lte: to }
      }
    },
    { $unwind: "$items" },
    {
      $lookup: {
        from: "products",
        localField: "items.product",
        foreignField: "_id",
        as: "productDetails"
      }
    },
    {
      $group: {
        _id: "$items.product",
        productName: { $first: "$items.name" },
        unitsSold: { $sum: "$items.quantity" },
        revenuePaise: {
          $sum: { $multiply: ["$items.pricePaise", "$items.quantity"] }
        },
        currentProduct: { $first: { $arrayElemAt: ["$productDetails", 0] } }
      }
    },
    {
      $project: {
        productName: 1,
        unitsSold: 1,
        revenuePaise: 1,
        currentStock: "$currentProduct.stock"
      }
    },
    { $sort: { revenuePaise: -1 } }
  ]);

  res.json({ from, to, summary });
}
