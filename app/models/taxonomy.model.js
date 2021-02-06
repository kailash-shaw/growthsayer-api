module.exports = (sequelize, Sequelize) => {
  const Taxonomy = sequelize.define("taxonomys", {
    meta_id:{
      type:Sequelize.INTEGER(11)
    },
    tag_name: {
      type: Sequelize.STRING(250)
    },
    tag_type: {
      type: Sequelize.ENUM('all','h1', 'h2', 'h3')
    },
    meta_id:{
      type:Sequelize.INTEGER(11)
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
    metaId: 'meta_id',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return Taxonomy;
};