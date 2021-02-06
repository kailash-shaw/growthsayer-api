const jwt = require("jsonwebtoken");
const db = require("../models");
const Op = db.Sequelize.Op;
const User = db.user;
const PasswordReset = db.PasswordReset;
const OrgLocation = db.orgLocation;
const Organization = db.organization;
const EmailTemplate = db.EmailTemplate;
const bcrypt = require("bcryptjs");
const config = require("../config/auth.config");
const logger = require("../helpers/logging");

const {
  userLog
} = require('../helpers/logger.helper');


const {
  sendMail
} = require("../helpers/user.helper");
const {
  randomString
} = require("../helpers/crypto.helper");


const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

exports.signin = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  User.findOne({
    where: {
      email: req.body.email,
      status_id: '1'
    }
  }).then(async user => {
    if (!user) {
      res.status(200).send({
        errors: [{
          accessToken: null,
          msg: "Please enter correct login information."
        }]
      });
      return;
    }

    var passwordIsValid = bcrypt.compareSync(
      req.body.password,
      user.password
    );

    if (!passwordIsValid) {
      res.status(200).send({
        errors: [{
          accessToken: null,
          msg: "Please enter correct login information."
        }]
      });
      return;
    }
    if (user.user_type_id != '1') {
      res.status(200).send({
        errors: [{
          accessToken: null,
          msg: "You are not authorized. Please login with correct login information."
        }]
      });
      return;
    }

    let userDetails = {
      user_id: user.id,
      user_public_id: user.public_id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      phone_no: user.phone_no,
      user_type_id: user.user_type_id
    };

    let logMsg = {
      public_key: false,
      user_id: user.id,
      page_id: 1,
      event: 'Visit',
      detail: 'Visit login page',
      logger_text: 'One user has looged',
      errorType: 'success'
    }
    await userLog(logMsg);

    const token = jwt.sign(userDetails, config.secret, {
      expiresIn: 86400 // 24 hours
    });

    userDetails.accessToken = token;

    delete userDetails.user_id;
    res.status(200).send(userDetails);

  }).catch(err => {

    logger.error(`${process.env.SERVER_VERSION} - user find error: ${err.message}`);
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });
};

exports.forgetPassword = (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  User.findOne({
    where: {
      email: req.body.email
    }
  }).then(async user => {
    if (!user) {
      res.status(200).send({
        errors: [{
          accessToken: null,
          msg: "Please enter correct login information."
        }]
      });
      return;
    }

    //reset password
    await PasswordReset.create({
      public_id: randomString(10),
      user_id: user.id,
      status_id: '1'
    }).then(async reset => {
      let mail_content = {
        to: user.email
      };


      await EmailTemplate.findOne({
        where: {
          content_id: 'forgot_password',
          status_id: '1'
        }
      }).then(async temaplte => {
        if (temaplte) {
          mail_content.subject = await temaplte.subject;
          let message = await temaplte.content.replace("[user_name]", `${user.first_name} ${user.last_name}`);
          let url = `${process.env.FRONTEND_URL}/reset-password/${reset.public_id}`;
          mail_content.message = await message.replace("[reset_password_link]", url).replace("[reset_password_link]", url).replace("[reset_password_link]", url);
        }
      }).catch((err) => {
        logger.error(`${process.env.SERVER_VERSION} - EmailTemplate find error: ${err.message}`);
      });
      //send mail
      await sendMail(mail_content);
      let log = {
        name: user.first_name + ' ' + user.last_name,
        email: user.email,
      }

      //set log
      let logMsg = {
        public_key: false,
        user_id: user.id,
        page_id: 3,
        event: 'Visit',
        detail: 'Visit reset password',
        logger_text: 'One user trying to reset his password',
        errorType: 'success'
      }
      await userLog(logMsg);



      return res.status(200).send({
        success: [{
          msg: 'Please check, reset password mail sent to your email inbox.'
        }]
      });
    });
  }).catch(err => {

    logger.error(`${process.env.SERVER_VERSION} - user find error: ${err.message}`);
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });
};

exports.resetPassword = (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  PasswordReset.findOne({
    where: {
      public_id: req.body.password_public_id,
      status_id: '1'
    }
  }).then(async password => {
    if (!password) {
      res.status(200).send({
        errors: [{
          msg: "Please provide valid password public id."
        }]
      });
      return;
    }
    let user_id = password.dataValues.user_id;

    await User.findOne({
      where: {
        id: user_id
      }
    }).then(async (user) => {
      if (!user) {
        res.status(200).send({
          errors: [{
            msg: "Your are not valid user."
          }]
        });
      }

      await User.update({
        'password': bcrypt.hashSync(req.body.password, 8),
      }, {
        where: {
          id: user_id
        }
      });
      await PasswordReset.update({
        status_id: '3'
      }, {
        where: {

          id: password.dataValues.id
        }
      }).catch((err) => {
        logger.error(`${process.env.SERVER_VERSION} - Password reset update error: ${err.message}`);
      });

      let mail_content = {
        to: user.email,
        user_name: user.first_name + ' ' + user.last_name,
        subject: "Passwoprd reset",
        message: `Your password changed successfully.`
      };
      await sendMail(mail_content);

      res.status(200).send({
        success: [{
          msg: 'Your password changed successfully.'
        }]
      });
    }).catch((err) => {
      logger.error(`${process.env.SERVER_VERSION} - user find error: ${err.message}`);
    });
  }).catch(err => {

    logger.error(`${process.env.SERVER_VERSION} - Password reset find error: ${err.message}`);
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });
};

exports.changePassword = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  User.findOne({
    where: {
      id: req.user_id
    }
  }).then(async (user) => {
    if (!user) {
      res.status(200).send({
        errors: [{
          accessToken: null,
          msg: "Please enter correct login information."
        }]
      });
      return;
    }

    var passwordIsValid = bcrypt.compareSync(
      req.body.old_password,
      user.password
    );

    if (!passwordIsValid) {
      res.status(200).send({
        errors: [{
          accessToken: null,
          msg: "Please enter correct old password."
        }]
      });
      return;
    }


    await User.update({
      password: bcrypt.hashSync(req.body.password, 8),
    }, {
      where: {
        id: user.id
      }
    }).then(async user_update => {
      let log = {
        name: user.first_name + ' ' + user.last_name,
        email: user.email,
      }

      // set log
      let logMsg = {
        public_key: false,
        user_id: user.id,
        page_id: 4,
        event: 'Visit',
        detail: 'Visit changed password',
        logger_text: 'One user changed his password',
        errorType: 'success'
      }
      await userLog(logMsg);


      res.status(200).send({
        success: [{
          msg: "You've changed password successfully."
        }]
      });

    }).catch((err) => {
      logger.error(`${process.env.SERVER_VERSION} - user update error: ${err.message}`);
    })
  }).catch(err => {

    logger.error(`${process.env.SERVER_VERSION} - user find error: ${err.message}`);
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });
};

exports.validate = (method) => {
  switch (method) {
    case 'signin': {
      return [
        check('email').not().isEmpty().withMessage("Email is required"),
        check('password').not().isEmpty().withMessage("Password is required")
      ]
    }
    case 'forgetPassword': {
      return [
        check('email').not().isEmpty().withMessage("Email is required")
      ]
    }
    case 'resetPassword': {
      return [
        check('password_public_id').not().isEmpty().withMessage("Please provide password public id.D"),
        check('password').not().isEmpty().withMessage("Pleased enter password.")
      ]
    }
    case 'changePassword': {
      return [
        check('old_password').not().isEmpty().withMessage("Please provide your old password."),
        check('password').not().isEmpty().withMessage("Please enter new password.")
      ]
    }
  }
}