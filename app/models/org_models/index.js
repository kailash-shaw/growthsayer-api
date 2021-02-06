const config = require("../../config/db.config.js");
const Sequelize = require("sequelize");

module.exports = function (db_name = '') {

  const sequelize_host = new Sequelize(
    db_name,
    config.USER,
    config.PASSWORD, {
      host: config.HOST,
      dialect: config.dialect,
      operatorsAliases: false,
      timezone: '+5:30',
      dialectOptions: {
        // useUTC: false, //for reading from database
        dateStrings: true,
        typeCast: function (field, next) { // for reading from database
          if (field.type === 'DATETIME') {
            return field.string()
          }
          return next()
        },
      },

      pool: {
        max: config.pool.max,
        min: config.pool.min,
        acquire: config.pool.acquire,
        idle: config.pool.idle
      },
      logging: false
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
      },
      logging: false
    }
  );

  let sequelize = '';
  if (config.HOST != "") {
    sequelize = sequelize_host;
  } else {
    sequelize = sequelize_socket;
  }

  return {
    sequelize: sequelize,
    Sequelize: Sequelize,
    // sync: sequelize.sync(),
    organizationLocation: require("./organizationLocation.model")(sequelize, Sequelize),
    orgDistributor: require("./orgDistributor.model")(sequelize, Sequelize),
    orgClass: require("./orgClass.model")(sequelize, Sequelize),
    orgClassDetail: require("./orgClassDetail.model")(sequelize, Sequelize),
    orgMeta: require("./orgMeta.model")(sequelize, Sequelize),
    orgBrand: require("./orgBrand.model")(sequelize, Sequelize),
    orgProduct: require("./orgProduct.model")(sequelize, Sequelize),
    orgSetting: require("./orgSetting.model")(sequelize, Sequelize),
    orgLog: require("./orgLog.model")(sequelize, Sequelize),
    buActual: require("./buActual.model")(sequelize, Sequelize),
    buForecast: require("./buForcast.model")(sequelize, Sequelize),
    tdActual: require("./tdActual.model")(sequelize, Sequelize),
    tdForecast: require("./tdForecast.model")(sequelize, Sequelize),
    reorder: require("./reorder.model")(sequelize, Sequelize),
    roiBooster: require("./roiBooster.model")(sequelize, Sequelize),
    roiPayload: require("./roiPayload.model")(sequelize, Sequelize)
  };
};