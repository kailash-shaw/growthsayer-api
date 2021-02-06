const router = require("express").Router();
const {
  authJwt
} = require("../../middleware");

const controller = require("../../controllers/org_controller/forecast.controller");

module.exports = function (app) {
  router.post(
    "/product-import", authJwt.verifyToken,
    controller.validate('producImport'),
    controller.producImport
  );
  router.post(
    "/product-list", authJwt.verifyToken,
    controller.validate('productList'),
    controller.productList
  );
  router.post(
    "/bu-actual-import",
    controller.validate('buActualImport'),
    controller.buActualImport
  );
  router.post(
    "/bu-forecast-list", authJwt.verifyToken,
    controller.validate('buForecastList'),
    controller.buForecastList
  );
  router.post(
    "/bu-forecast-line-chart", authJwt.verifyToken,
    controller.validate('buForecastLineChart'),
    controller.buForecastLineChart
  );
  router.get(
    "/bu-forecast-download",
    controller.validate('buForecastDownload'),
    controller.buForecastDownload
  );
  router.get(
    "/td-forecast-download",
    controller.validate('tdForecastDownload'),
    controller.tdForecastDownload
  );

  router.post(
    "/bu-actual-list", authJwt.verifyToken,
    controller.validate('buList'),
    controller.buList
  );

  router.post(
    "/td-actual-import", authJwt.verifyToken,
    controller.validate('tdActualImport'),
    controller.tdActualImport
  );
  router.post(
    "/td-actual-list", authJwt.verifyToken,
    controller.validate('tdActualList'),
    controller.tdActualList
  );
  router.post(
    "/td-forecast-list", authJwt.verifyToken,
    controller.validate('tdForecastList'),
    controller.tdForecastList
  );
  router.post(
    "/td-forecast-line-chart", authJwt.verifyToken,
    controller.validate('tdForecastLineChart'),
    controller.tdForecastLineChart
  );


  router.post(
    "/roi-booster-import", authJwt.verifyToken,
    controller.validate('roiBoosterImport'),
    controller.roiBoosterImport
  );

  router.post(
    "/roi-booster-list", authJwt.verifyToken,
    controller.validate('roiBoosterList'),
    controller.roiBoosterList
  );
  router.post(
    "/roi-booster-detail", authJwt.verifyToken,
    controller.validate('roiBoosterDetail'),
    controller.roiBoosterDetail
  );
  router.post(
    "/roi-booster-dismiss", authJwt.verifyToken,
    controller.validate('roiBoosterDismiss'),
    controller.roiBoosterDismiss
  );


  router.post(
    "/reorder-list", authJwt.verifyToken,
    controller.validate('reorderList'),
    controller.reorderList
  );
  router.post(
    "/reorder-search-list", authJwt.verifyToken,
    controller.validate('reorderSearchList'),
    controller.reorderSearchList
  );
  router.post(
    "/reorder-sub-type-list", authJwt.verifyToken,
    controller.validate('reorderSubTypeList'),
    controller.reorderSubTypeList
  );
  router.get(
    "/reorder-download",
    controller.validate('reorderDownload'),
    controller.reorderDownload
  );


  router.post(
    "/h1-list", authJwt.verifyToken,
    controller.validate('h1List'),
    controller.h1List
  );
  router.post(
    "/h2-list", authJwt.verifyToken,
    controller.validate('h2List'),
    controller.h2List
  );
  router.post(
    "/h3-list", authJwt.verifyToken,
    controller.validate('h3List'),
    controller.h3List
  );
  router.post(
    "/bu-woc", authJwt.verifyToken,
    controller.validate('buWoc'),
    controller.buWoc
  );
  router.post(
    "/td-woc", authJwt.verifyToken,
    controller.validate('tdWoc'),
    controller.tdWoc
  );

  router.post(
    "/ro-woc", authJwt.verifyToken,
    controller.validate('roWoc'),
    controller.roWoc
  );
  router.post(
    "/td-week-id", authJwt.verifyToken,
    controller.validate('tdWeekId'),
    controller.tdWeekId
  );
  router.post(
    "/bu-week-id", authJwt.verifyToken,
    controller.validate('buWeekId'),
    controller.buWeekId
  );
  router.post(
    "/table", authJwt.verifyToken,
    controller.validate('forecastTable'),
    controller.forecastTable
  );

  // app.use(process.env.ROUTE_PATH + "/forecast", authJwt.verifyToken, router);
  app.use(process.env.ROUTE_PATH + "/forecast", router);

};