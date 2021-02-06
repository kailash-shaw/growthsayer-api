module.exports = (sequelize, Sequelize) => {
  const PasswordReset = sequelize.define("password_resets", {
    id: {
      type: Sequelize.BIGINT(20),
      primaryKey: true
    },

    public_id: {
      type: Sequelize.STRING(50)
    },
    user_id: {
      type: Sequelize.INTEGER
    },

    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return PasswordReset;
};