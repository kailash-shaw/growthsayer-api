const router = require("express").Router();


const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/classHierarchy.controller");

module.exports = function (app) {
  router.post(
    "/hierarchy-list",
    // controller.validate('hierarchyList'),

    controller.hierarchyList
  );
  router.post(
    "/menu-list",
    // controller.validate('hierarchyList'),

    controller.menuList
  );

  router.post(
    "/org-menu-list",
    controller.validate('orgMenuList'),
    controller.orgMenuList
  );

  app.use(process.env.ROUTE_PATH + "/class", authJwt.verifyToken, router);

};