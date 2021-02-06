module.exports = (sequelize, Sequelize) => {
  const EmailTemplate = sequelize.define("email_templates", {
    id: {
      type: Sequelize.INTEGER,
      primaryKey: true
    },
    content_id: {
      type: Sequelize.STRING(255)
    },
    subject: {
      type: Sequelize.STRING(255)
    },
    content: {
      type: Sequelize.TEXT
    },
    status_id: {
      type: Sequelize.INTEGER
    }
  }, {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return EmailTemplate;
};