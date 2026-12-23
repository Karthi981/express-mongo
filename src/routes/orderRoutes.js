import { Router } from "express";
import { checkout, myOrders, salesSummary } from "../controllers/orderController.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.post("/checkout", authenticate, checkout);
router.get("/mine", authenticate, myOrders);
router.get("/admin/sales-summary", authenticate, authorize("ADMIN"), salesSummary);

export default router;
