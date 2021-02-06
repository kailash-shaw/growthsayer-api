const router = require("express").Router();


const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/setting.controller");

module.exports = function (app) {
  router.post(
    "/create-by-value",
    controller.validate('createByValue'),
    controller.createByValue
  );
  router.post(
    "/create-by-id",
    controller.validate('createByID'),
    controller.createByID
  );

  router.post(
    "/alter",
    controller.validate('alter'),
    controller.alter
  );
  router.post(
    "/between",
    controller.validate('between'),
    controller.between
  );
  router.post(
    "/drop-db",
    controller.validate('dropDb'),
    controller.dropDb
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

  router.post(
    "/list",
    controller.validate('list'),
    controller.list
  );


  app.use(process.env.ROUTE_PATH + "/setting", authJwt.verifyToken, router);

};