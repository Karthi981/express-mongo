import { Router } from "express";
import { createProduct, listProducts } from "../controllers/productController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { productSchema } from "../validators/schemas.js";

const router = Router();

router.get("/", listProducts);
router.post("/", authenticate, authorize("ADMIN"), validate(productSchema), createProduct);

export default router;
