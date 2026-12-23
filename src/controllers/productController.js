import mongoose from "mongoose";
import Product from "../models/Product.js";

export async function createProduct(req, res) {
  const product = await Product.create(req.body);
  res.status(201).json({ product });
}

export async function listProducts(req, res) {
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  const match = { isActive: true };

  if (req.query.category && mongoose.isValidObjectId(req.query.category)) {
    match.category = new mongoose.Types.ObjectId(req.query.category);
  }

  if (req.query.minPrice || req.query.maxPrice) {
    match.pricePaise = {};
    if (req.query.minPrice) match.pricePaise.$gte = Math.max(Number(req.query.minPrice), 0);
    if (req.query.maxPrice) match.pricePaise.$lte = Math.max(Number(req.query.maxPrice), 0);
  }

  if (req.query.search) {
    match.name = { $regex: req.query.search.trim(), $options: "i" };
  }

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "categoryDetails"
      }
    },
    { $unwind: { path: "$categoryDetails", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        name: 1,
        description: 1,
        pricePaise: 1,
        stock: 1,
        category: {
          _id: "$categoryDetails._id",
          name: "$categoryDetails.name"
        },
        createdAt: 1
      }
    },
    { $sort: { createdAt: -1 } },
    {
      $facet: {
        data: [{ $skip: skip }, { $limit: limit }],
        metadata: [{ $count: "total" }]
      }
    }
  ];

  const [result] = await Product.aggregate(pipeline);
  const total = result.metadata[0]?.total || 0;

  res.json({
    products: result.data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}
