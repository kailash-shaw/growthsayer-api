module.exports = (sequelize, Sequelize) => {
  const tdActual = sequelize.define("td_actuals", {
    class_id: {
      type: Sequelize.INTEGER(11)
    },
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    location_id: {
      type: Sequelize.INTEGER(11)
    },
    week_id: {
      type: Sequelize.STRING(50)
    },
    year: {
      type: Sequelize.INTEGER(11)
    },
    quarter: {
      type: Sequelize.STRING('10')
    },
    on_hand: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    target_oh: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    receipts: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    demand: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    unit_sales: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    adjustment: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    production: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    auv: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
    },
    auc: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
    },
    created_at: {
      // type: Sequelize.
      type: Sequelize.DATE
      // defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    },
    updated_at: {
      type: Sequelize.DATE
    }
  }, {
    timestamps: false,
    // createdAt: 'created_at',
    // updatedAt: 'updated_at',
    charset: 'utf8',
    collate: 'utf8_general_ci',
    indexes: [{
        fields: [
          'class_id'
        ]
      },
      {
        fields: [

          'organization_id'
        ]
      },
      {
        fields: [

          'location_id'
        ]
      },
      {
        fields: [

          'week_id'
        ]
      },
      {
        fields: [

          'year'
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

          'receipts'

        ]
      },
      {
        fields: [

          'demand'
        ]
      },
      {
        fields: [

          'unit_sales'
        ]
      },
      {
        fields: [

          'adjustment'

        ]
      },
      {
        fields: [

          'production'
        ]
      },
      {
        fields: [

          'auv'
        ]
      },
      {
        fields: [

          'auc'
        ]
      },
      {
        fields: [
          'created_at'
        ]
      }
    ]
  });

  return tdActual;
};