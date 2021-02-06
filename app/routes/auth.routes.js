const router = require("express").Router();
const {
  authJwt
} = require("../middleware");

const controller = require("../controllers/auth.controller");

module.exports = function (app) {
  router.post("/signin", controller.validate('signin'), controller.signin);
  router.post("/forget-password", controller.validate('forgetPassword'), controller.forgetPassword);
  router.post("/reset-password", controller.validate('resetPassword'), controller.resetPassword);

  router.post("/change-password",
    authJwt.verifyToken,
    controller.validate('changePassword'),
    controller.changePassword);

  app.use(process.env.ROUTE_PATH + "/", router);
};