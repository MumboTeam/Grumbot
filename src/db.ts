import { Sequelize } from "sequelize";
import config from "./config.js";

const sequelize = new Sequelize(
  config.secrets.db_database,
  config.secrets.db_user,
  config.secrets.db_password,
  {
    host: config.secrets.db_host,
    dialect: config.secrets.db_dialect,
    logging: false,
    define: {
      charset: "utf8mb4",
      collate: "utf8mb4_uca1400_ai_ci",
    },
  },
);

export default sequelize;
