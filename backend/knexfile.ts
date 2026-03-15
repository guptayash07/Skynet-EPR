import type { Knex } from "knex";
import dotenv from "dotenv";

dotenv.config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

const config: { [key: string]: Knex.Config } = {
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

export default config;

