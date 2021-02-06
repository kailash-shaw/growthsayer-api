module.exports = (sequelize, Sequelize) => {
  const Organization = sequelize.define("organizations", {
    name: {
      type: Sequelize.STRING(250)
    },
    public_id: {
      type: Sequelize.STRING(50)
    },
    masking_id: {
      type: Sequelize.INTEGER(11)
    },
    org_type_id: {
      type: Sequelize.INTEGER(11)
    },
    subscription_plan_id: {
      type: Sequelize.STRING(50)
    },
    org_subscription_id: {
      type: Sequelize.STRING(50)
    },
    logo: {
      type: Sequelize.STRING(250)
    },
    db_name: {
      type: Sequelize.STRING(50)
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

  return Organization;
};