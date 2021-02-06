const bcrypt = require("bcryptjs");
const db = require("../models");
const User = db.user;
const Op = db.Sequelize.Op;
const logger = require("../helpers/logging");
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
  getOrgPubKey
} = require("../helpers/user.helper");

const {
  corpImage,
  deleteGCFile

} = require('../helpers/image.helper');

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
    user_type_id: 1,
    organization_id: orgId.id,
    profile_image: '',
    status_id: req.body.status_id
  }).then(user => {
    return res.status(200).send({
      "success": [{
        "msg": "You've created the admin user successfully."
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

exports.update = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  // update User to Database

  User.update({
    first_name: req.body.first_name,
    last_name: req.body.last_name,
    email: req.body.email,
    phone_no: req.body.phone_no,
    status_id: req.body.status_id
  }, {
    where: {
      public_id: req.body.user_public_id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've updated the admin user successfully."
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

exports.updatePassword = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  User.update({
    password: bcrypt.hashSync(req.body.password, 8),
  }, {
    where: {
      public_id: req.body.user_public_id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've updated the admin user password successfully."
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
  }).then(user => {
    return res.status(200).send({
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

    res.status(200).send({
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
  // create organization
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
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
  };

  if (req.query.name) {
    let name = req.query.name;
    search_query = `AND concat(users.first_name, ' ', users.last_name) LIKE :name`;
    replacement.name = '%' + name + '%';
  }
  if (req.query.email) {
    let email = req.query.email;
    search_query = search_query.concat(` AND users.email LIKE :email`);
    replacement.email = '%' + email + '%';
  }
  if (req.query.phone) {
    let phone = req.query.phone;
    search_query = search_query.concat(` AND users.phone_no LIKE :phone`);
    replacement.phone = '%' + phone + '%';
  }

  //user list
  const sql = `select users.public_id as user_public_id, users.first_name, users.last_name, users.email, users.phone_no, users.user_type_id, users.profile_image, users.status_id, users.created_at, users.updated_at
  FROM users
  
  WHERE users.user_type_id = 1
  and users.status_id != '3'
  ${search_query}
  ORDER BY users.id DESC
  LIMIT :limit OFFSET :offset`;

  db.sequelize.query(sql, {
    replacements: replacement,
    type: db.sequelize.QueryTypes.SELECT
  }).then(async users => {
    //total user count
    const sql = `select count(users.id) as total_count
        FROM users
        
        WHERE users.user_type_id = 1
        and users.status_id != '3'
        ${search_query}
        ORDER BY users.id DESC
        LIMIT :limit OFFSET :offset`;

    db.sequelize.query(sql, {
      replacements: replacement,
      type: db.sequelize.QueryTypes.SELECT
    }).then(async (user_count) => {

      return res.status(200).send({
        users: await users,
        query: {
          total_count: await user_count[0].total_count
        }
      });
    }).catch(err => {
      let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

      logger.error(msg);

      return res.status(200).send({
        errors: [{
          msg: msg
        }]
      });
    });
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

exports.view = (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  // view organization user
  const sql = `SELECT users.public_id as user_public_id, users.first_name, users.last_name, users.email, 
  users.phone_no, users.user_type_id, users.profile_image, users.status_id
  FROM users
  WHERE users.status_id !='3' and users.public_id =:public_id`;

  db.sequelize.query(sql, {
    replacements: {
      public_id: req.body.user_public_id
    },
    type: db.sequelize.QueryTypes.SELECT
  }).then(async user => {
    res.status(200).send({
      user: user
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;
    //error log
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

              reject(msg);
            });
          });
        }),

        check('phone_no').not().isEmpty().withMessage("Please enter phone number."),
        check('user_public_id').not().isEmpty().withMessage("Please provide user public id."),
        check('status_id').not().isEmpty().withMessage("Please provide status.")
      ]
    }
    case 'list': {
      return [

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