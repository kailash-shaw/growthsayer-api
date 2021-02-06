module.exports = (sequelize, Sequelize) => {
  const BuForecast = sequelize.define("bu_forecasts", {
    item_id: {
      type: Sequelize.INTEGER(11),
    },
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    location_id: {
      type: Sequelize.INTEGER(11)
    },
    distributor_id: {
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
    receipts: {
      type: Sequelize.INTEGER(11),
      defaultValue: 0
    },
    planned_receipts: {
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
          'distributor_id'
        ]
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
          'receipts'
        ]
      },
      {
        fields: [
          'planned_receipts'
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

  return BuForecast;
};