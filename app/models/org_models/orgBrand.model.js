module.exports = (sequelize, Sequelize) => {
  const OrgBrands = sequelize.define("org_brands", {
    brand_name: {
      type: Sequelize.STRING(250),
      allowNull: false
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
          'brand_name'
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

  return OrgBrands;
};