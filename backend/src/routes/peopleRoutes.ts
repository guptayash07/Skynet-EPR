import { Router } from "express";
import { getPeople } from "../controllers/peopleController";

export const peopleRoutes = Router();

peopleRoutes.get("/people", getPeople);

