import express from "express";
import {
  trackInstallEvent,
} from "../controllers/analytics.controller.js";

const router = express.Router();

router.post("/install", trackInstallEvent);

export default router;