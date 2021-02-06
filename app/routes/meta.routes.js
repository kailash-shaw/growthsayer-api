const router = require("express").Router();


const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/metaController.controller");

module.exports = function (app) {
  router.post(
    "/list",
    controller.list
  );

  app.use(process.env.ROUTE_PATH + "/meta", authJwt.verifyToken, router);

};