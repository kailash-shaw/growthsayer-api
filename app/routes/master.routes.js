const router = require("express").Router();
const {
  authJwt
} = require("../middleware");
const controller = require("../controllers/master.controller");

module.exports = function (app) {
  router.post("/all-data",
    controller.allMasterData
  );

  app.use(process.env.ROUTE_PATH + "/master", authJwt.verifyToken, router);

};