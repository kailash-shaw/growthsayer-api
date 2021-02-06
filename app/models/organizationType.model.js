module.exports = (sequelize, Sequelize) => {
  const OrganizationType = sequelize.define("org_types", {
    name: {
      type: Sequelize.STRING(150)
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

  return OrganizationType;
};