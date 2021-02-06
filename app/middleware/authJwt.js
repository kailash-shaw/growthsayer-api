const jwt = require("jsonwebtoken");
const config = require("../config/auth.config.js");
const db = require("../models");
const User = db.user;
const userType = db.userType;

verifyToken = (req, res, next) => {
  let token = req.token;
  if (!token) {
    res.status(403).send({
      errors: [{
        msg: "Please provide authentication token."
      }]
    });
  }

  jwt.verify(token, config.secret, (err, decoded) => {
    if (err) {
      res.status(401).send({
        errors: [{
          msg: "You're not authorized."
        }]
      });
    }
    req.user_id = decoded.user_id;
    // req.userName = decoded.userName;
    next();
  });
};
downloadVerifyToken = (req, res, next) => {
  let token = req.params.token;
  if (!token) {
    res.status(403).send({
      errors: [{
        msg: "Please provide authentication token."
      }]
    });
  }

  jwt.verify(token, config.secret, (err, decoded) => {
    if (err) {
      res.status(401).send({
        errors: [{
          msg: "You're not authorized."
        }]
      });
    }
    req.user_id = decoded.user_id;
    // req.userName = decoded.userName;
    next();
  });
};

isAdmin = (req, res, next) => {
  User.findByPk(req.user_id).then(async user => {
    await userType.findOne({
      where: {
        id: user.user_type_id
      }
    }).then((type) => {
      if (type.id == 1) {
        next();
        return;
      }
      res.status(403).send({
        message: "Require Admin Role!"
      });
      return;
    });
  });
};
orgAdmin = (req, res, next) => {
  User.findByPk(req.user_id).then(async user => {
    await userType.findOne({
      where: {
        id: user.user_type_id
      }
    }).then((type) => {
      if (type.id == 2) {
        next();
        return;
      }
      res.status(403).send({
        message: "Require Admin Role!"
      });
      return;
    });
  });
};
orgEmployee = (req, res, next) => {
  User.findByPk(req.user_id).then(async user => {
    await userType.findOne({
      where: {
        id: user.user_type_id
      }
    }).then((type) => {
      if (type.id == 3) {
        next();
        return;
      }
      res.status(403).send({
        message: "Require Admin Role!"
      });
      return;
    });
  });
};

const authJwt = {
  verifyToken: verifyToken,
  isAdmin: isAdmin,
  orgAdmin: orgAdmin,
  orgEmployee: orgEmployee
};
module.exports = authJwt;