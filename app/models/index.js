const config = require("../config/db.config.js");

const Sequelize = require("sequelize");

const sequelize_host = new Sequelize(
  config.DB,
  config.USER,
  config.PASSWORD, {
    host: config.HOST,
    dialect: config.dialect,
    operatorsAliases: '0',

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
    }
  }
);

const sequelize_socket = new Sequelize(
  config.DB,
  config.USER,
  config.PASSWORD, {
    dialect: config.dialect,
    operatorsAliases: '0',

    timezone: '+5:30',
    dialectOptions: {
      socketPath: config.SOCKET,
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



const db = {};

db.Sequelize = Sequelize;


if (config.HOST != "") {
  sequelize = sequelize_host;
} else {
  sequelize = sequelize_socket;
}


//sequelize = sequelize_socket;

db.sequelize = sequelize;

db.user = require("../models/user.model.js")(sequelize, Sequelize);
db.PasswordReset = require("../models/passwordReset.model")(sequelize, Sequelize);
db.userType = require("../models/userType.model")(sequelize, Sequelize);

db.organization = require("../models/organization.model")(sequelize, Sequelize);
db.OrgTypeRel = require("../models/orgTypeRel.model")(sequelize, Sequelize);
//db.orgLocation = require("../models/organizationLocation.model")(sequelize, Sequelize);
db.orgType = require("../models/organizationType.model")(sequelize, Sequelize);
db.Country = require("../models/country.model")(sequelize, Sequelize);
db.SubscriptionFeature = require("../models/subscriptionFeatures.model")(sequelize, Sequelize);
db.SubscriptionPlan = require("../models/subscriptionPlan.model")(sequelize, Sequelize);
db.SubscriptionPlanFeature = require("../models/SubscriptionPlanFeature.model")(sequelize, Sequelize);
db.OrgSubscription = require("../models/orgSubscription.model")(sequelize, Sequelize);
db.ApiMaster = require("../models/apiMaster.model")(sequelize, Sequelize);
db.OrgApi = require("../models/orgApi.model")(sequelize, Sequelize);
db.EmailTemplate = require("../models/emailTemplate.model")(sequelize, Sequelize);
db.Setting = require("../models/setting.model")(sequelize, Sequelize);

db.Meta = require("../models/meta.model")(sequelize, Sequelize);
db.Taxonomy = require("../models/taxonomy.model")(sequelize, Sequelize);
db.Class = require("../models/class.model")(sequelize, Sequelize);
db.ClassDetail = require("../models/classDetails")(sequelize, Sequelize);
db.ForecastQueue = require("./forecastQueue.model")(sequelize, Sequelize);
db.Status = require("./status.model")(sequelize, Sequelize);

db.Taxonomy.belongsTo(db.Meta, {
  foreignKey: 'meta_id'
});


module.exports = db;