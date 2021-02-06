module.exports = (sequelize, Sequelize) => {
  const ForecastQueue = sequelize.define("forecast_queues", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    location_id: {
      type: Sequelize.INTEGER(11)
    },
    week_id: {
      type: Sequelize.STRING(50),
    },

    td_forecast_start: {
      type: Sequelize.ENUM('0', '1')
    },
    bu_forecast_start: {
      type: Sequelize.ENUM('0', '1')
    },
    job_start: {
      type: Sequelize.ENUM('0', '1')
    },
    is_job_completed: {
      type: Sequelize.ENUM('0', '1')
    },
    job_completeion_date: {
      type: Sequelize.DATE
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

        fields: ['organization_id']
      },
      {

        fields: ['week_id']
      },
      {

        fields: ['job_start']

      },
      {

        fields: ['is_job_completed']

      },
      {

        fields: ['created_at']
      }
    ]
  });

  return ForecastQueue;
};