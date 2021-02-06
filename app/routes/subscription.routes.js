const router = require("express").Router();


const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/subscriptionPlan.controller");

module.exports = function (app) {
  router.post(
    "/list",
    controller.validate('list'),
    controller.list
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
    "/delete",
    controller.validate('delete'),
    controller.delete
  );

  app.use(process.env.ROUTE_PATH + "/subscription", authJwt.verifyToken, router);

};