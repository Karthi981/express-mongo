import { Router } from "express";
import { addToCart, getCart, removeFromCart } from "../controllers/cartController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { cartItemSchema } from "../validators/schemas.js";

const router = Router();

router.use(authenticate);
router.get("/", getCart);
router.post("/items", validate(cartItemSchema), addToCart);
router.delete("/items/:productId", removeFromCart);

export default router;
