module.exports = (sequelize, Sequelize) => {
  const OrgApi = sequelize.define("org_apis", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    api_id: {
      type: Sequelize.INTEGER(11)
    }
  }, {
    primaryKey: false,
    timestamps: false,
    freezeTableName: true
  });
  OrgApi.removeAttribute('id');
  return OrgApi;
};