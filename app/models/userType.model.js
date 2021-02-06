module.exports = (sequelize, Sequelize) => {
  const Role = sequelize.define("user_types", {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true
    },
    name: {
      type: Sequelize.STRING
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Role;
};