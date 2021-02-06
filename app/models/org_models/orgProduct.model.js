module.exports = (sequelize, Sequelize) => {
  const OrgProduct = sequelize.define("org_products", {
    masking_id: {
      type: Sequelize.STRING(50),
    },
    distributor_id: {
      type: Sequelize.INTEGER(11)
    },
    brand_id: {
      type: Sequelize.INTEGER(11)
    },
    class_id: {
      type: Sequelize.INTEGER(11)
    },
    product_name: {
      type: Sequelize.STRING(250),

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
        unique: true,
        fields: [
          'masking_id'
        ]
      },
      {

        fields: [
          'distributor_id'
        ]
      },
      {

        fields: [
          'brand_id'
        ]
      },
      {

        fields: [
          'class_id'
        ]
      },
      {

        fields: [
          'product_name'
        ]
      },
      {

        fields: [
          'status_id'
        ]
      },
      {

        fields: [
          'created_at'
        ]
      }
    ]
  });

  return OrgProduct;
};