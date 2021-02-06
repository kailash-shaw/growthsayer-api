module.exports = (sequelize, Sequelize) => {
  const reorders = sequelize.define("reorders", {
    item_id: {
      type: Sequelize.INTEGER(11),
    },
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    location_id: {
      type: Sequelize.INTEGER(11)
    },

    year: {
      type: Sequelize.INTEGER(11)
    },
    week_id: {
      type: Sequelize.STRING(50)
    },
    quarter: {
      type: Sequelize.STRING(10)
    },
    on_hand: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    target_oh: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    raw_receipts: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
    },
    planned_receipts: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },

    auc: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
    },
    week_of_creation: {
      type: Sequelize.STRING(50)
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
        fields: ['item_id']
      },
      {
        fields: ['organization_id']
      },
      {
        fields: ['location_id']
      },

      {
        fields: [
          'year'
        ]
      },
      {
        fields: [
          'week_id'
        ]
      },
      {
        fields: [
          'quarter'
        ]
      },
      {
        fields: [
          'on_hand'
        ]
      },
      {
        fields: [

          'target_oh'
        ]
      },

      {
        fields: [
          'raw_receipts'
        ]
      },
      {
        fields: [
          'planned_receipts'
        ]
      },
      {
        fields: [
          'auc'
        ]
      },
      {
        fields: [
          'week_of_creation'
        ]
      },
      {
        fields: [
          'created_at'
        ]
      }
    ]
  });

  return reorders;
};