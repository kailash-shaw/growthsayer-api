module.exports = (sequelize, Sequelize) => {
  const Setting = sequelize.define("settings", {
    name: {
      type: Sequelize.STRING(250)
    },
    value: {
      type: Sequelize.STRING(250)
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    },
    created_at: {
      type: Sequelize.DATE
    },
    updated_at: {
      type: Sequelize.DATE
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Setting;
};