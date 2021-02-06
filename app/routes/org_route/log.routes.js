const router = require("express").Router();
const {
  authJwt
} = require("../../middleware");

const controller = require("../../controllers/org_controller/log.controller");

module.exports = function (app) {
  router.post(
    "/list",
    controller.validate('list'),
    controller.list
  );


  app.use(process.env.ROUTE_PATH + "/log", authJwt.verifyToken, router);

};