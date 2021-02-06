module.exports = (sequelize, Sequelize) => {
  const Organization = sequelize.define("class_details", {
    class_id: {
      type: Sequelize.INTEGER(11)
    },
    meta_id: {
      type: Sequelize.INTEGER(11)
    },
    meta_type: {
      type: Sequelize.ENUM('h1', 'h2', 'h3')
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
        'class_id', 'meta_id', 'meta_type'
      ]
    }]
  });

  return Organization;
};