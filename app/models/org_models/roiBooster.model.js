module.exports = (sequelize, Sequelize) => {
  const RoiBooster = sequelize.define("roi_boosters", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    dismiss_by: {
      type: Sequelize.BIGINT(20)
    },
    booster_id: {
      type: Sequelize.STRING(50)
    },
    head_line: {
      type: Sequelize.TEXT
    },
    summary: {
      type: Sequelize.TEXT
    },

    dead_line: {
      type: Sequelize.DATE
    },
    deadline_description: {
      type: Sequelize.TEXT
    },

    value: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
    },
    status: {
      type: Sequelize.ENUM('1', '7')
    },
    viewed: {
      type: Sequelize.ENUM('0', '1')
    },
    priority: {
      type: Sequelize.ENUM('8', '9', '10')
    },
    usefulness: {
      type: Sequelize.STRING(250)
    },
    resolution: {
      type: Sequelize.STRING(250)
    },

    extended_summary: {
      type: Sequelize.TEXT
    },
    recommended_actions: {
      type: Sequelize.TEXT
    },

    action_button_display: {
      type: Sequelize.STRING(250)
    },

    action_button_path: {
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
    charset: 'utf8',
    collate: 'utf8_general_ci',
    indexes: [{
        fields: ['booster_id']
      },
      {
        fields: ['dismiss_by']
      },
      {
        fields: ['dead_line']
      },
      {
        fields: ['status']
      },
      {
        fields: ['viewed']
      },
      {
        fields: ['priority']
      }
    ]
  });

  return RoiBooster;
};