const router = require("express").Router();
const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/cron.controller");

module.exports = function (app) {
  router.get("/mail-test", controller.mailTest);
  router.get("/database", controller.database);
  router.get("/multi-database-test", controller.multiDatabaseTest);
  router.get("/multi-export-test", controller.multiExportTest);

  router.post("/image-test", controller.imageTest);
  router.post("/csv-buffer", controller.csvBuffer);
  

  app.use(process.env.ROUTE_PATH + "/cron", router);
};