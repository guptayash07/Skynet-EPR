import { Router } from "express";
import { peopleRoutes } from "./peopleRoutes";
import { eprRoutes } from "./eprRoutes";

export const apiRoutes = Router();

apiRoutes.use("/api", peopleRoutes);
apiRoutes.use("/api", eprRoutes);

