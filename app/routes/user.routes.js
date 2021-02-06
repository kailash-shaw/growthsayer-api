const {
  authJwt
} = require("../middleware");
const controller = require("../controllers/user.controller");

module.exports = function (app) {

  //app.use(authJwt.verifyToken)

  var router = require("express").Router();

  router.post(
    "/user",
    controller.userBoard
  );

  
 
  router.post("/sharp", controller.sharp);
  router.post("/sharp-delete", controller.gcDelete);

  app.use(process.env.ROUTE_PATH + "/admin", authJwt.verifyToken, router);
};