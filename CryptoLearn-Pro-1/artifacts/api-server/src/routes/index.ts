import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import coursesRouter from "./courses";
import paymentsRouter from "./payments";
import quizRouter from "./quiz";
import progressRouter from "./progress";
import simulatorRouter from "./simulator";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/courses", coursesRouter);
router.use("/payments", paymentsRouter);
router.use("/quiz", quizRouter);
router.use("/progress", progressRouter);
router.use("/simulator", simulatorRouter);

export default router;
