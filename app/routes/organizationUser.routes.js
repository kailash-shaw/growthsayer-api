const router = require("express").Router();
const {
  verifySignUp,
  authJwt
} = require("../middleware");
const controller = require("../controllers/organizationUser.controller");



module.exports = function (app) {
  router.post("/signin",
    controller.validate('signin'),
    controller.signin);

  router.post("/registration",
    controller.validate('registration'),
    controller.registration
  );

  router.post("/list",
    authJwt.verifyToken,
    controller.validate('list'),
    controller.list
  );
  router.post("/edit",
    authJwt.verifyToken,
    controller.view
  );
  router.post("/view",
    authJwt.verifyToken,
    controller.view
  );

  router.post("/update",
    authJwt.verifyToken,
    controller.validate('update'),
    controller.update
  );
  router.post("/update-password",
    authJwt.verifyToken,
    controller.validate('updatePassword'),
    controller.updatePassword
  );
  router.post("/update-profile",
    authJwt.verifyToken,
    controller.validate('updateProfile'),
    controller.updateProfile
  );
  router.post("/update-profile-pic",
    authJwt.verifyToken,

    controller.updateProfilePic
  );
  router.post("/delete-profile-pic",
    authJwt.verifyToken,
    controller.deleteProfilePic
  );
  router.post("/delete",
    authJwt.verifyToken,
    controller.validate('delete'),
    controller.delete
  );

  app.use(process.env.ROUTE_PATH + "/organization/user", router);
};