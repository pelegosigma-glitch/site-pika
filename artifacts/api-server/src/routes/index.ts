import { Router, type IRouter } from "express";
import healthRouter from "./health";
import keysRouter from "./keys";
import ticketsRouter from "./tickets";
import couponsRouter from "./coupons";

const router: IRouter = Router();

router.use(healthRouter);
router.use(keysRouter);
router.use(ticketsRouter);
router.use(couponsRouter);

export default router;
