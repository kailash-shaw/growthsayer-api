const router = require("express").Router();
const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/script.controller");

module.exports = function (app) {
 // router.post("/treez-class-import", controller.treezClassImport);

 // global
  router.post("/treez-class-details-import", controller.treezClassDetailsImport);
  // local step 1
  router.post("/org-class-details-import", controller.orgClassDetailsImport);

  // local step 2
  router.post("/org-meta-import", controller.orgMetaImport);

  // local step 3
  router.post("/org-external-meta-import", controller.orgExternalMetaImport);


  router.post("/meta-import", controller.metaImport);

  router.post("/readymade-meta-import", controller.readymadeMetaImport);

  router.post("/taxonomy-import", controller.taxonomyImport);

  router.post("/treez-location-import", controller.treezLocationImport);
  router.post("/treez-distributor-import", controller.treezDistributorsImport);
  router.post("/treez-brands-import", controller.treezBrandsImport);
  router.post("/treez-products-import", controller.treezProductsImport);

  // temporary
  router.post("/forecast-table", controller.forecastTable);


  app.use(process.env.ROUTE_PATH + "/script", router);
};