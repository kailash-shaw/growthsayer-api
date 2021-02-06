const router = require("express").Router();
const {
  authJwt
} = require("../../middleware");

const controller = require("../../controllers/org_controller/orgSetting.controller");

module.exports = function (app) {

  router.post(
    "/list",
    controller.validate('list'),
    controller.list
  );


  router.post(
    "/edit",
    controller.validate('view'),
    controller.view
  );
  router.post(
    "/update",
    controller.validate('update'),
    controller.update
  );

  app.use(process.env.ROUTE_PATH + "/org/setting", authJwt.verifyToken, router);

};