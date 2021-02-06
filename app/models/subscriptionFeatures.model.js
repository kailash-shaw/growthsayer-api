module.exports = (sequelize, Sequelize) => {
  const SubscriptionFeature = sequelize.define("subscription_features", {
    name: {
      type: Sequelize.STRING(150)
    },
    sortname: {
      type: Sequelize.STRING(3)
    },
    phonecode: {
      type: Sequelize.INTEGER
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return SubscriptionFeature;
};