const config = require("../config/db.config");
const Sequelize = require("sequelize");

exports.org_connection = (db_name = '') => {

  const sequelize_host = new Sequelize(
    db_name,

    config.USER,
    config.PASSWORD, {
      host: config.HOST,
      dialect: config.dialect,
      operatorsAliases: false,
      pool: {
        max: config.pool.max,
        min: config.pool.min,
        acquire: config.pool.acquire,
        idle: config.pool.idle
      }
    }
  );

  const sequelize_socket = new Sequelize(
    db_name,
    config.USER,
    config.PASSWORD, {
      dialect: config.dialect,
      operatorsAliases: false,
      dialectOptions: {
        socketPath: config.SOCKET
      },

      pool: {
        max: config.pool.max,
        min: config.pool.min,
        acquire: config.pool.acquire,
        idle: config.pool.idle
      }
    }
  );



  const db = {};

  //db.Sequelize = Sequelize;

  if (config.HOST != "") {
    sequelize = sequelize_host;
  } else {
    sequelize = sequelize_socket;
  }

  //db.sequelize = sequelize;
  return sequelize;
}