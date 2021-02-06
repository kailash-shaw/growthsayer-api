module.exports = (sequelize, Sequelize) => {
  const Country = sequelize.define("countries", {
    name: {
      type: Sequelize.STRING(150)
    },
    sortname: {
      type: Sequelize.STRING(3)
    },
    phonecode: {
      type: Sequelize.INTEGER
    },
    status_id: {
      type: Sequelize.ENUM('0', '1', '3')
    }
  }, {
    timestamps: false,
  });

  return Country;
};