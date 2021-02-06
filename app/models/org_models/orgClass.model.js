module.exports = (sequelize, Sequelize) => {
  const OrgClass = sequelize.define("org_classes", {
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
        unique: true,
        fields: [
          'masking_id'
        ]
      },
      {

        fields: [
          'status_id'
        ]
      },
      {

        fields: [
          'created_at'
        ]
      }
    ]
  });

  return OrgClass;
};