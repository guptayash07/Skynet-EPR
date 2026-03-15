import knex, { type Knex } from "knex";
import config from "../../knexfile";

const env = process.env.NODE_ENV ?? "development";
const envConfig = config[env];
if (!envConfig) {
  throw new Error(`Missing knex config for NODE_ENV=${env}`);
}

export const db: Knex = knex(envConfig);

