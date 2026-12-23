import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

export async function getCart(req, res) {
  const cart = await Cart.findOne({ user: req.user.id })
    .populate("items.product", "name pricePaise stock isActive")
    .lean();

  res.json({ cart: cart || { user: req.user.id, items: [] } });
}

export async function addToCart(req, res) {
  const { productId, quantity } = req.body;

  const product = await Product.findOne({
    _id: productId,
    isActive: true
  }).lean();

  if (!product) return res.status(404).json({ message: "Product not found" });

  const userId = new mongoose.Types.ObjectId(req.user.id);
  const productObjectId = new mongoose.Types.ObjectId(productId);

  const updated = await Cart.findOneAndUpdate(
    { user: userId },
    [
      {
        $set: {
          user: userId,
          items: {
            $let: {
              vars: { currentItems: { $ifNull: ["$items", []] } },
              in: {
                $cond: [
                  { $in: [productObjectId, "$$currentItems.product"] },
                  {
                    $map: {
                      input: "$$currentItems",
                      as: "item",
                      in: {
                        $cond: [
                          { $eq: ["$$item.product", productObjectId] },
                          { $mergeObjects: ["$$item", { quantity: { $add: ["$$item.quantity", quantity] } }] },
                          "$$item"
                        ]
                      }
                    }
                  },
                  {
                    $concatArrays: [
                      "$$currentItems",
                      [{ product: productObjectId, quantity }]
                    ]
                  }
                ]
              }
            }
          }
        }
      }
    ],
    { new: true, upsert: true }
  );

  res.json({ message: "Cart updated", cart: updated });
}

export async function removeFromCart(req, res) {
  const { productId } = req.params;

  if (!mongoose.isValidObjectId(productId)) {
    return res.status(400).json({ message: "Invalid product ID" });
  }

  const cart = await Cart.findOneAndUpdate(
    { user: req.user.id },
    { $pull: { items: { product: productId } } },
    { new: true }
  );

  res.json({ cart });
}
