exports.test = (sequelize, Sequelize) => {
  const Test = sequelize.define("test", {
    name: {
      type: Sequelize.STRING(250)
    },
    address: {
      type: Sequelize.STRING(50)
    },
    email: {
      type: Sequelize.STRING(50)
    }
  });

  return Test;
};