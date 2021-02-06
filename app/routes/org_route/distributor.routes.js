const router = require("express").Router();
const {
  authJwt
} = require("../../middleware");

const controller = require("../../controllers/org_controller/distributor.controller");

module.exports = function (app) {
  router.post(
    "/import",
    controller.validate('import'),
    controller.import
  );
  router.post(
    "/create",
    controller.validate('create'),
    controller.create
  );

  router.post(
    "/view",
    controller.validate('view'),
    controller.view
  );

  router.post(
    "/update",
    controller.validate('update'),
    controller.update
  );

  router.post(
    "/list",
    controller.validate('list'),
    controller.list
  );

  router.post(
    "/delete",
    controller.validate('delete'),
    controller.delete
  );

  app.use(process.env.ROUTE_PATH + "/distributor", authJwt.verifyToken, router);

};