module.exports = (sequelize, Sequelize) => {
  const Status = sequelize.define("statuses", {
    status: {
      type: Sequelize.STRING(255)
    }
  }, {
    primaryKey: false,
    timestamps: false,
    freezeTableName: true
  });
  //Status.removeAttribute('id');
  return Status;
};