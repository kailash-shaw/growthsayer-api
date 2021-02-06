const router = require("express").Router();


const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/organization.controller");

module.exports = function (app) {
  router.post(
    "/list",
    controller.validate('list'),
    controller.list
  );
  router.post(
    "/view",
    controller.validate('view'),
    controller.view
  );

  router.post(
    "/create",
    controller.validate('create'),
    controller.create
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
  router.post(
    "/location-list",
    controller.validate('locationList'),
    controller.locationList
  );
  router.post(
    "/subscription-assign",
    controller.validate('subscriptionAssign'),
    controller.subscriptionAssign
  );

  app.use(process.env.ROUTE_PATH + "/organization", authJwt.verifyToken, router);

};