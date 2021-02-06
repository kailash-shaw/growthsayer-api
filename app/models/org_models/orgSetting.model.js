module.exports = (sequelize, Sequelize) => {
  const OrgSetting = sequelize.define("org_settings", {
    name: {
      type: Sequelize.STRING(250)
    },
    value: {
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
    charset: 'utf8',
    collate: 'utf8_general_ci',
    indexes: [{

        fields: [
          'value'
        ]
      },
      {

        fields: [
          'status_id'
        ]
      }, {

        fields: [
          'created_at'
        ]
      }
    ]

  });

  return OrgSetting;
};