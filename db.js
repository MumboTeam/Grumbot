const { Sequelize } = require("sequelize");
const config = require("./secrets.json");

const sequelize = new Sequelize(
  config.db_database,
  config.db_user,
  config.db_password,
  {
    host: config.db_host,
    dialect: config.db_dialect,
    logging: false,
  }
);

module.exports = sequelize;
