module.exports = (sequelize, Sequelize) => {
  const SubscriptionPlan = sequelize.define("subscription_plans", {
    name: {
      type: Sequelize.STRING(150)
    },
    description: {
      type: Sequelize.TEXT
    },
    monthly_price: {
      type: Sequelize.DECIMAL(15, 2)
    },
    annually_price: {
      type: Sequelize.DECIMAL(15, 2)
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return SubscriptionPlan;
};