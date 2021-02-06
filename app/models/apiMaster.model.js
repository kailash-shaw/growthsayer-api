module.exports = (sequelize, Sequelize) => {
  const ApiMasters = sequelize.define("api_masters", {
    feature_id: {
      type: Sequelize.INTEGER(11)
    },
    plan_id: {
      type: Sequelize.INTEGER(11)
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });
  return ApiMasters;
};