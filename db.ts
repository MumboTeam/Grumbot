import { Sequelize } from "sequelize";
import config from "./config/index.js";

const sequelize = new Sequelize(
  config.secrets.db_database,
  config.secrets.db_user,
  config.secrets.db_password,
  {
    host: config.secrets.db_host,
    dialect: config.secrets.db_dialect,
    logging: false,
  }
);

export default sequelize;
