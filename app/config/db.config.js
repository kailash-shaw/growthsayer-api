module.exports = {
  HOST: process.env.DB_HOST,
  SOCKET: process.env.DB_SOCKET,
  USER: process.env.DB_USER,
  PASSWORD: process.env.DB_PASS,
  DB: process.env.DB_DATABASE,
  dialect: "mysql",
  define: {
    underscored: false,
    freezeTableName: false,
    charset: 'utf8',
    dialectOptions: {
      collate: 'utf8_general_ci'
    },
    // timestamps: true
  },
  pool: {
    max: 5,
    min: 0,
    acquire: 50000,
    idle: 10000
  }
};