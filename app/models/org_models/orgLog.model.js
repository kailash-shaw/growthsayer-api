module.exports = (sequelize, Sequelize) => {
  const OrgLogs = sequelize.define("org_logs", {
    user_id: {
      type: Sequelize.BIGINT(20),
      allowNull: false
    },
    page_id: {
      type: Sequelize.INTEGER(11),
      allowNull: false
    },
    event: {
      type: Sequelize.STRING(250)
    },
    detail: {
      type: Sequelize.TEXT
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
          'user_id'
        ]
      },
      {

        fields: [
          'page_id'
        ]
      }
    ]
  });

  return OrgLogs;
};