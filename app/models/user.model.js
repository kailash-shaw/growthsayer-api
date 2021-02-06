module.exports = (sequelize, Sequelize) => {
  const User = sequelize.define("users", {
    public_id: {
      type: Sequelize.STRING
    },
    first_name: {
      type: Sequelize.STRING
    },
    last_name: {
      type: Sequelize.STRING
    },
    email: {
      type: Sequelize.STRING
    },
    password: {
      type: Sequelize.STRING
    },
    phone_no: {
      type: Sequelize.STRING

    },
    user_type_id: {
      type: Sequelize.INTEGER
    },
    org_location_id: {
      type: Sequelize.INTEGER
    },
    organization_id: {
      type: Sequelize.INTEGER
    },
    profile_image: {
      type: Sequelize.STRING
    },
    status_id: {
      type: Sequelize.STRING
    },
    created_at: {
      type: Sequelize.DATE
    },
    updated_at: {
      type: Sequelize.DATE
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return User;
};