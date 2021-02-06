module.exports = (sequelize, Sequelize) => {
  const RoiPayload = sequelize.define("roi_payloads", {

    roi_booster_id: {
      type: Sequelize.INTEGER(11)
    },
    date: {
      type: Sequelize.STRING(50)
    },



    on_hand: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
    },
    sale: {
      type: Sequelize.DECIMAL(14, 3),
      defaultValue: 0.00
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
      fields: ['roi_booster_id']
    }]
  });

  return RoiPayload;
};