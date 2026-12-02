import { Sequelize } from "sequelize";
import config from "./config.js";

const floodgateSequelize = new Sequelize(
  config.secrets.floodgate_db_database,
  config.secrets.floodgate_db_user,
  config.secrets.floodgate_db_password,
  {
    host: config.secrets.floodgate_db_host,
    dialect: config.secrets.floodgate_db_dialect,
    logging: false,
  },
);

export default floodgateSequelize;
