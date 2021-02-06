module.exports = (sequelize, Sequelize) => {
  const OrgDistributor = sequelize.define("org_distributors", {
    organization_id: {
      type: Sequelize.INTEGER(11)
    },

    masking_id: {
      type: Sequelize.STRING(50)
    },

    distributor_name: {
      type: Sequelize.STRING(250),
      allowNull: false
    },
    website: {
      type: Sequelize.STRING(250),
      allowNull: true
    },
    address: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    address2: {
      type: Sequelize.TEXT,
      allowNull: true
    },
    city: {
      type: Sequelize.STRING(250),
      allowNull: true
    },
    state: {
      type: Sequelize.STRING(250),
      allowNull: true
    },
    zip: {
      type: Sequelize.STRING(50),
      allowNull: true
    },
    contact_name: {
      type: Sequelize.STRING(250),
      allowNull: true
    },
    email: {
      type: Sequelize.STRING(250),
      allowNull: true
    },
    phone_number: {
      type: Sequelize.STRING(50),
      allowNull: true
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
          'masking_id'
        ]
      }, {

        fields: [
          'distributor_name'
        ]
      }, {

        fields: [
          'email'
        ]
      }, {

        fields: [
          'phone_number'
        ]
      }, {

        fields: [
          'status_id'
        ]
      }, {

        fields: [
          'created_at'
        ]
      },
    ]

  });

  return OrgDistributor;
};