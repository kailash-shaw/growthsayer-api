module.exports = (sequelize, Sequelize) => {
  const Organization = sequelize.define("classes", {
    masking_id: {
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
    updatedAt: 'updated_at',
    charset: 'utf8',
    collate: 'utf8_general_ci',
    indexes: [{

      fields: [
        'status_id', 'created_at'
      ]
    }]
  });

  return Organization;
};