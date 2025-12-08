const { Sequelize } = require("sequelize");
const config = require("./config");
console.log("Secrets loaded:", config.secrets);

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

module.exports = sequelize;
