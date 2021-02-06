module.exports = (sequelize, Sequelize) => {
  const OrgTypeRel = sequelize.define("org_type_rel", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    org_type_id: {
      type: Sequelize.INTEGER(11)
    },
    api_id: {
      type: Sequelize.INTEGER(11)
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return OrgTypeRel;
};