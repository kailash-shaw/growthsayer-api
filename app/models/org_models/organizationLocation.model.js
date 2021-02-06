module.exports = (sequelize, Sequelize) => {
  const OrganizationLocation = sequelize.define("org_locations", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },
    public_id: {
      type: Sequelize.STRING(50)
    },
    masking_id: {
      type: Sequelize.STRING(50),
      allowNull: true,
    },
    ext_location_id: {
      type: Sequelize.STRING(100),
      allowNull: true,
    },
    location_name: {
      type: Sequelize.STRING(250)
    },
    address: {
      type: Sequelize.TEXT
    },
    city: {
      type: Sequelize.STRING(250)
    },
    state: {
      type: Sequelize.STRING(250)
    },
    country_id: {
      type: Sequelize.INTEGER(11)
    },
    is_primary: {
      type: Sequelize.ENUM('0', '1')
    },
    zip_code: {
      type: Sequelize.STRING(20)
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
          'organization_id'
        ]
      },
      {

        fields: [
          'public_id'
        ]
      }, {

        fields: [
          'masking_id'
        ]
      }, {

        fields: [
          'country_id', 'is_primary', 'status_id', 'created_at'
        ]
      }, {

        fields: [
          'is_primary'
        ]
      }, {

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

  return OrganizationLocation;
};