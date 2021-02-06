const bcrypt = require("bcryptjs");
const db = require("../models");
const User = db.user;
const Op = db.Sequelize.Op;
const config = require("../config/auth.config");


const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

const {
  randomString
} = require("../helpers/crypto.helper");

const {
  getLocPubKey,
  getOrgPubKey,
  getOrgByUserPubKey,
  getOrgByUserID,
  getUserPubKey
} = require("../helpers/user.helper");

const {
  corpImage,
  deleteGCFile

} = require('../helpers/image.helper');

const {
  log
} = require("../helpers/logger.helper");
const {
  userLog
} = require('../helpers/logger.helper');

const logger = require("../helpers/logging");

const Organization = db.organization;
const jwt = require("jsonwebtoken");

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
    if (user.user_type_id == '1') {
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

    var db_name = null;
    await Organization.findOne({
      where: {
        id: user.organization_id,
        status_id: '1'
      }
    }).then(async org => {
      if (!org) {
        if (user.user_type_id != 1) {
          res.status(200).send({
            errors: [{
              accessToken: null,
              msg: "Your Organization is not Active. Please contact with Growth Sayer."
            }]
          });
          return;
        }
      } else {
        db_name = org.db_name;
        userDetails.org_public_id = org.public_id;
        userDetails.organization_name = org.name;
      }
    }).catch((err) => {
      logger.error(`organization find error: ${err.message}`);
    });

    const token = jwt.sign(userDetails, config.secret, {
      expiresIn: 86400 // 24 hours
    });

    let msg = `${process.env.SERVER_VERSION} - One user has loggedin with following details : \'${JSON.stringify(userDetails)}\'.`;
    logger.info(msg);

    userDetails.accessToken = token;

    if (db_name) {
      let log_data = {
        user_id: user.id,
        page_id: 1,
        event: 'Visit',
        detail: 'One user has loggedin.'
      };
      await log(db_name, log_data);
    }



    delete userDetails.user_id;
    res.status(200).send(userDetails);

  }).catch(err => {

    logger.error(`user find error: ${err.message}`);
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });
};

exports.registration = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  // Save User to Database 
  let orgId = await getOrgPubKey(req.body.org_public_id);

  if (!orgId) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide location public id.'
      }]
    });
    return;
  }

  User.create({
    public_id: randomString(10),
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    email: req.body.email,
    password: bcrypt.hashSync(req.body.password, 8),
    phone_no: req.body.phone_no,
    user_type_id: req.body.user_type_id,
    organization_id: orgId.id,
    profile_image: '',
    status_id: '1'
  }).then(async user => {

    let userDetails = {
      user_public_id: user.public_id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      phone_no: user.phone_no
    };

    let logMsg = {
      public_key: false,
      user_id: req.user_id,
      page_id: 15,
      event: 'Visit',
      detail: 'User Created',
      logger_text: `One user has created in with following details : \'${JSON.stringify(userDetails)}\'.`,
      errorType: 'success'
    }
    await userLog(logMsg);

    res.status(200).send({
      "success": [{
        "msg": "You've created the organization user successfully."
      }]
    });

  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  organization user create error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};

exports.update = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  // update User to Database
  let orgId = await getOrgPubKey(req.body.org_public_id);
  if (!orgId) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide location public id.'
      }]
    });
    return;
  }

  User.update({
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    email: req.body.email,
    phone_no: req.body.phone_no,
    user_type_id: req.body.user_type_id,
    org_id: orgId.id,
    profile_image: '',
    status_id: req.body.status_id
  }, {
    where: {
      public_id: req.body.user_public_id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've updated the organization user successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  reorder actual list error : ${err.message}`;

    logger.error(msg);

    return res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};

exports.updatePassword = async (req, res) => {


  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  let user_public_id = req.body.user_public_id;

  User.update({
    password: bcrypt.hashSync(req.body.password, 8),
  }, {
    where: {
      public_id: user_public_id
    }
  }).then(async user => {

    let userDetail = await getUserPubKey(user_public_id);

    let userDetails = {
      user_id: userDetail.id,
      user_public_id: userDetail.public_id,
      first_name: userDetail.first_name,
      last_name: userDetail.last_name,
      email: userDetail.email,
      phone_no: userDetail.phone_no,
      user_type_id: userDetail.user_type_id
    };


    let org_db = await getOrgByUserPubKey(user_public_id);
    if (org_db) {
      let log_data = {
        user_id: req.user_id,
        page_id: 4,
        event: 'Visit',
        detail: 'One user has updated his password.'
      };
      await log(org_db.db_name, log_data);

      userDetails.organization_name = org_db.name;
    }


    let msg = `${process.env.SERVER_VERSION} - One user has loggedin with following details : \'${JSON.stringify(userDetails)}\'.`;
    logger.info(msg);


    res.status(200).send({
      "success": [{
        "msg": "You've updated the organization user password successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);
    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });


};

exports.updateProfile = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  let userDetail = {
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    email: req.body.email,
    phone_no: req.body.phone_no
  };
  User.update(userDetail, {
    where: {
      id: req.user_id
    }
  }).then(async user => {
    //set log
    let msg = `${process.env.SERVER_VERSION} -  One user has updated his profile with the following details : \'${JSON.stringify(userDetail)}\'.`
    logger.info(msg);

    let db_name = '';
    if (db_name) {
      let log_data = {
        user_id: req.user_id,
        page_id: 4,
        event: 'Visit',
        detail: msg
      };

      // console.log(log_data);

      await log(db_name, log_data);
    }


    res.status(200).send({
      "success": [{
        "msg": "You've updated the profile successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};

exports.updateProfilePic = async (req, res) => {
  if (!req.file) {
    res.status(200).json({
      errors: [{
        msg: "Please select profile picture."
      }]
    });
    return;
  }
  var file = req.file;
  if (file.mimetype == "image/png" || file.mimetype == "image/jpg" || file.mimetype == "image/jpeg") {
    //cb(null, true);
  } else {
    res.status(200).json({
      errors: [{
        msg: 'Only .png, .jpg and .jpeg format allowed!'
      }]
    });
    return;
  }

  var file_name = '';
  User.findOne({
    where: {
      id: req.user_id
    }
  }).then(async (user) => {



    let dir = process.env.PROFILE_IMAGE_DIR;
    let sub_folder_name = [{
        sub_folder_name: 'original',
        width: null
      }, {
        sub_folder_name: 'thumb',
        width: 60
      },
      {
        sub_folder_name: 'preview',
        width: 200

      }
    ];

    if (user.profile_image) {
      file_name = user.profile_image;
      const file_delete = await deleteGCFile(file_name, dir, sub_folder_name);
    }
    file_name = randomString(10);
    const imageUrl = await corpImage(file, file_name, dir, sub_folder_name);


    User.update({
      profile_image: file_name + '.png'
    }, {
      where: {
        id: req.user_id
      }
    }).then(user => {
      res.status(200).send({
        "success": [{
          "msg": "You've updated the profile picture successfully.",
          image_url: imageUrl
        }]
      });
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};

exports.deleteProfilePic = async (req, res) => {
  let dir = process.env.PROFILE_IMAGE_DIR;
  let sub_folder_name = [{
      sub_folder_name: 'original',
      width: null
    }, {
      sub_folder_name: 'thumb',
      width: 60
    },
    {
      sub_folder_name: 'preview',
      width: 200

    }
  ];

  User.findOne({
    where: {
      id: req.user_id
    }
  }).then(async user => {
    if (user.profile_image) {
      const file_delete = await deleteGCFile(user.profile_image, dir, sub_folder_name);
      if (file_delete) {
        await User.update({
          profile_image: ''
        }, {
          where: {
            id: user.id
          }
        }).then(() => {
          res.status(200).send({
            "success": [{
              "msg": "You've deleted the profile picture successfully."
            }]
          });
        });
      }
    } else {
      res.status(200).send({
        "error": [{
          "msg": "Profile picture not found."
        }]
      });
    }

  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    return res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};

exports.delete = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  User.update({
    status_id: '3'
  }, {
    where: {
      public_id: req.body.user_public_id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've delete the organization user successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};


exports.list = async (req, res) => {

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  var limit = req.query.limit;
  var offset = req.query.offset;
  var search_keyword = '';
  var search_query = '';

  var replacement = {
    offset: parseInt(offset),
    limit: parseInt(limit),
    org_id: org.id,
  };
  var count_replacement = {
    org_id: org.id,
  };

  if (req.query.name) {
    let name = req.query.name;
    search_query = `AND concat(users.first_name, ' ', users.last_name) LIKE :name`;
    replacement.name = '%' + name + '%';
    count_replacement.name = '%' + name + '%';
  }
  if (req.query.email) {
    let email = req.query.email;
    search_query = search_query.concat(` AND users.email LIKE :email`);
    replacement.email = '%' + email + '%';
    count_replacement.email = '%' + email + '%';
  }
  if (req.query.phone) {
    let phone = req.query.phone;
    search_query = search_query.concat(` AND users.phone_no LIKE :phone`);
    replacement.phone = '%' + phone + '%';
    count_replacement.phone = '%' + phone + '%';
  }


  let sort_by = "users.id";
  let sort_type = "desc";


  if (req.query.sort_by) {
    let sortBy = req.query.sort_by;
    // users.first_name, users.last_name, users.email, users.phone_no,
    if (sortBy == "first_name") {
      sort_by = "users.first_name";
    } else if (sortBy == "last_name") {
      sort_by = "users.last_name";
    } else if (sortBy == "email") {
      sort_by = "users.email";
    } else if (sortBy == "phone_no") {
      sort_by = "users.phone_no";
    }
  }
  if (req.query.sort_type) {
    let sortType = req.query.sort_type;
    if (sortType == "asc") {
      sort_type = "asc";
    } else if (sortType == "desc") {
      sort_type = "desc";
    }
  }


  // user list
  const sql = `select users.public_id as user_public_id, users.first_name, users.last_name, users.email, users.phone_no, users.user_type_id, users.profile_image, users.status_id, users.created_at, users.updated_at,
  org.public_id as org_public_id

  FROM users
  JOIN organizations as org 
  ON org.id = users.organization_id
  
  WHERE users.status_id != '3' 
  and users.organization_id =:org_id
  ${search_query}
  ORDER BY users.id DESC
  LIMIT :limit OFFSET :offset`;
  console.log(sql)
  db.sequelize.query(sql, {
    replacements: replacement,
    type: db.sequelize.QueryTypes.SELECT
  }).then(async users => {
    /***:-total count-:***/
    const sql = `select count(users.id) as total_count
      FROM users
      JOIN organizations as org 
      ON org.id = users.organization_id
      
      WHERE users.status_id != '3' 
      and users.organization_id =:org_id
      ${search_query}`;
    // console.log(sql)
    db.sequelize.query(sql, {
      replacements: count_replacement,
      type: db.sequelize.QueryTypes.SELECT
    }).then(async (user_count) => {

      res.status(200).send({
        users: await users,
        query: {
          total_count: await user_count[0].total_count
        }
      });
    }).catch(err => {
      let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

      logger.error(msg);

      res.status(200).send({
        errors: [{
          msg: msg
        }]
      });
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};

exports.view = (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  // view organization user
  const sql = `SELECT
users.public_id as user_public_id, users.first_name, users.last_name, users.email, users.phone_no, users.user_type_id, users.profile_image, users.status_id,

  org.name as org_name, org.public_id as org_public_id, org.org_type_id, org.subscription_plan_id, org.org_subscription_id, 

  org_types.name as org_type_name,
  sub_plan.name as subscription_plan_name, org_apis.api_id, api_masters.api_name

  FROM users
  LEFT JOIN organizations as org ON org.id= users.organization_id
  LEFT JOIN org_types ON org_types.id = org.org_type_id
  JOIN statuses ON statuses.id = users.status_id
  LEFT JOIN subscription_plans as sub_plan ON sub_plan.id = org.subscription_plan_id
  LEFT JOIN org_apis ON org_apis.organization_id = org.id
  LEFT JOIN api_masters ON api_masters.id = org_apis.api_id

  WHERE users.status_id !='3' and users.public_id =:public_id`;
  db.sequelize.query(sql, {
    replacements: {
      public_id: req.body.user_public_id
    },
    type: db.sequelize.QueryTypes.SELECT
  }).then(async user => {

    user.map(async (data, index) => {

      if (data.profile_image) {
        data.profile_image = {
          thumb: `${process.env.STORAGE_BASE_URL}${process.env.BUCKET_NAME}/${process.env.PROFILE_IMAGE_DIR}thumb/${data.profile_image}`,
          preview: `${process.env.STORAGE_BASE_URL}${process.env.BUCKET_NAME}/${process.env.PROFILE_IMAGE_DIR}preview/${data.profile_image}`
        }
      } else {
        data.profile_image = null;
      }

      return await data;
    });

    res.status(200).send({
      user: await user
    });
  }).catch(err => {

    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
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
    case 'registration': {
      return [
        check('first_name').not().isEmpty().withMessage("Please enter first name."),
        check('last_name').not().isEmpty().withMessage("Please enter last name."),
        check('email').not().isEmpty().withMessage("Please enter email.")
        .isEmail()
        .withMessage('Please enter valid email.')
        .custom((value, {
          req
        }) => {
          return new Promise((resolve, reject) => {
            User.findOne({
              where: {
                email: req.body.email,
                status_id: {
                  [Op.ne]: '3',
                }
              }
            }).then(user => {
              if (user) {
                reject(new Error('This email is already in use.'));
                return;
              }
              resolve(true);
            }).catch(err => {
              let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

              logger.error(msg);

              reject(msg);
            });
          });
        }),
        check('password').not().isEmpty().withMessage("Please enter password."),
        check('phone_no').not().isEmpty().withMessage("Please enter phone number."),
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('status_id').not().isEmpty().withMessage("Please provide status.")
      ]
    }
    case 'update': {
      return [
        check('first_name').not().isEmpty().withMessage("Please enter first name."),
        check('last_name').not().isEmpty().withMessage("Please enter last name."),
        check('email').not().isEmpty().withMessage("Please enter email.")
        .isEmail()
        .withMessage('Please enter valid email.')
        .custom((value, {
          req
        }) => {
          return new Promise((resolve, reject) => {
            User.findOne({
              where: {
                email: req.body.email,
                public_id: {
                  [Op.ne]: req.body.user_public_id,
                },
                status_id: {
                  [Op.ne]: '3',
                }
              }
            }).then(user => {
              if (user) {
                reject(new Error('This email is already in use.'));
                return;
              }
              resolve(true);
            }).catch(err => {
              let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

              logger.error(msg);
              reject(err);
            });
          });
        }),

        check('phone_no').not().isEmpty().withMessage("Please enter phone number."),
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('status_id').not().isEmpty().withMessage("Please provide status.")
      ]
    }
    case 'list': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('limit').not().isEmpty().withMessage("limit is required"),
        check('offset').not().isEmpty().withMessage("offset is required")
      ]
    }
    case 'view': {
      return [
        check('user_public_id').not().isEmpty().withMessage("Please provide user public id.")
      ]
    }
    case 'updatePassword': {
      return [
        check('user_public_id').not().isEmpty().withMessage("Please provide user public id."),
        check('password').not().isEmpty().withMessage("Please provide user public id.")
      ]
    }
    case 'updateProfile': {
      return [
        check('first_name').not().isEmpty().withMessage("Please enter first name."),
        check('last_name').not().isEmpty().withMessage("Please enter last name."),
        check('phone_no').not().isEmpty().withMessage("Please enter phone number.")
      ]
    }

    case 'delete': {
      return [
        check('user_public_id').not().isEmpty().withMessage("Please provide user public id.")
      ]
    }

  }
}