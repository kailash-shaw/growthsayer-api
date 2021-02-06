module.exports = (sequelize, Sequelize) => {
  const Organization = sequelize.define("metas", {
    masking_id: {
      type: Sequelize.STRING(50)
    },
    meta_name: {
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
    updatedAt: 'updated_at',
  });

  return Organization;
};