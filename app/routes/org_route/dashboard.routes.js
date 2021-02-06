const router = require("express").Router();
const {
  authJwt
} = require("../../middleware");

const controller = require("../../controllers/org_controller/dashboard.controller");

module.exports = function (app) {
  router.post(
    "/roi-booster",
    controller.validate('roi-booster'),
    controller.roiBooster
  );

  router.post(
    "/sales",
    controller.validate('sales'),
    controller.sales
  );

  router.post(
    "/reorder-recommendation",
    controller.validate('reorder-recommendation'),
    controller.reorderRecommendation
  );

  router.post(
    "/five-weeks-forecast",
    controller.validate('five-weeks-forecast'),
    controller.fiveWeeksForecast
  );

  app.use(process.env.ROUTE_PATH + "/dashboard/widgets", authJwt.verifyToken, router);

};