import { Router } from "express";
import {
  assistSuggestedRemarks,
  createEprRecord,
  getEprDetail,
  getEprSummaryByPerson,
  listEprs,
  patchEprRecord
} from "../controllers/eprController";

export const eprRoutes = Router();

eprRoutes.get("/epr", listEprs);
eprRoutes.get("/epr/summary/:personId", getEprSummaryByPerson);
eprRoutes.get("/epr/:id", getEprDetail);
eprRoutes.post("/epr", createEprRecord);
eprRoutes.patch("/epr/:id", patchEprRecord);
eprRoutes.post("/epr/assist", assistSuggestedRemarks);

