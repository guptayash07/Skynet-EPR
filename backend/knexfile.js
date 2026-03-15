"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL is required");
}
const config = {
    development: {
        client: "pg",
        connection: connectionString,
        migrations: {
            directory: "./src/db/migrations"
        },
        seeds: {
            directory: "./src/db/seeds"
        }
    }
};
exports.default = config;
