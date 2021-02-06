module.exports = (sequelize, Sequelize) => {
  const Organization = sequelize.define("org_metas", {
    meta_name: {
      type: Sequelize.STRING(250)
    },
    created_at: {
      type: Sequelize.DATE
    },
    updated_at: {
      type: Sequelize.DATE
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  });

  return Organization;
};