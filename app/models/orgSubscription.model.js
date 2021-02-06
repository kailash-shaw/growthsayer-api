module.exports = (sequelize, Sequelize) => {
  const OrgSubscription = sequelize.define("org_subscriptions", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    org_location_id: {
      type: Sequelize.INTEGER(11)
    },
    subscription_plan_id: {
      type: Sequelize.INTEGER(11)
    },
    prices: {
      type: Sequelize.DECIMAL(15, 2)
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    },
    strat_date: {
      type: Sequelize.DATEONLY
    },
    end_date: {
      type: Sequelize.DATEONLY
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return OrgSubscription;
};