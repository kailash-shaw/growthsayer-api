module.exports = (sequelize, Sequelize) => {
  const SubscriptionPlanFeature = sequelize.define("subscription_plans_features", {
    feature_id: {
      type: Sequelize.INTEGER(11)
    },
    plan_id: {
      type: Sequelize.INTEGER(11)
    }
  }, {
    primaryKey: false,
    timestamps: false,
    freezeTableName: true
  });
  SubscriptionPlanFeature.removeAttribute('id');
  return SubscriptionPlanFeature;
};