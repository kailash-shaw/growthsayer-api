const date = require('date-and-time');
const bcrypt = require("bcryptjs");

const orgConnection = require("../models/org_models");

const db = require("../models");
const Op = db.Sequelize.Op;
const sequelize = db.sequelize;
const Org = db.organization;
const Location = db.orgLocation;
const OrgTypeRel = db.OrgTypeRel;
const OrgSubscription = db.OrgSubscription;
const OrgApi = db.OrgApi;
const User = db.user;

const logger = require("../helpers/logging");

const {
  randomString,
  zeroPad
} = require("../helpers/crypto.helper");
const {
  getOrgPubKey
} = require("../helpers/user.helper");

const {
  getSubPlan,
  getSubPlanList
} = require("../helpers/subscription.helper");


const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');



exports.create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  /***:-Create organization masking id-:**/
  var org_masking_id = 0;
  await Org.findAll({
    attributes: [
      [sequelize.fn('max', sequelize.col('masking_id')), 'max_id']
    ],
    raw: true,
  }).then((max_id) => {
    let maxNext = 1000;
    if (max_id[0].max_id) {
      let maxVal = max_id[0].max_id + 1;
      org_masking_id = maxVal;
    } else {
      org_masking_id = maxNext;
    }
  });

  Org.create({
    public_id: randomString(10),
    name: req.body.name,
    masking_id: org_masking_id,
    status_id: req.body.status_id
  }).then(async org_id => {

    let org_types = req.body.org_type_id;
    let orgTypeIds = [];

    if (org_types.length > 0) {
      org_types.map((type_id, index) => {
        orgTypeIds.push({
          organization_id: org_id.id,
          org_type_id: type_id,
          status_id: '1'
        });
      });
      await OrgTypeRel.bulkCreate(orgTypeIds);
    }

    await OrgApi.create({
      organization_id: org_id.id,
      api_id: req.body.api_id,
    }).then((result) => {
      console.log('org api created');
    }).catch((err) => {
      let msg = `${process.env.SERVER_VERSION} - org api  error : ${err.message}`;

      logger.error(msg);

      console.log(msg);
    });

    // create organization admin user
    let userData = {
      public_id: randomString(10),
      first_name: req.body.first_name,
      last_name: req.body.last_name,
      email: req.body.email,
      password: bcrypt.hashSync(req.body.password, 8),
      phone_no: req.body.phone_no,
      organization_id: org_id.id,
      org_location_id: 0,
      user_type_id: 2,
      profile_image: '',
      status_id: '1'
    };
    console.log(userData);
    await User.create(userData);

    /***:- create new database for organization  -:**/
    let org_database = `org${org_id.id}`;

    await orgConnection('').sequelize.query(`CREATE DATABASE ${org_database};`).then(async data => {

      await orgConnection(`${org_database}`).sequelize.sync({
        alter: true
      }).then(async (result) => {

        /***:-Copy setting data into new org setting-:***/
        await orgConnection(`${org_database}`).sequelize.query(`INSERT INTO ${org_database}.org_settings(SELECT * FROM  ${process.env.DB_DATABASE}.settings)`).then((dd) => {
          console.log('ddd', dd);
        }).catch((err) => {
          let msg = `${process.env.SERVER_VERSION} - setting data copy   error : ${err.message}`;

          logger.error(msg);

          console.log(msg);
        });
      }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} - data base creation error : ${err.message}`;

        logger.error(msg);

        console.log(msg);
      });


      /***:- update database name-:**/
      await db.sequelize.query(`UPDATE organizations SET db_name = '${org_database}' WHERE id = ${org_id.id}`);
    }).catch(err => {
      let msg = `${process.env.SERVER_VERSION} - We are facing problem to create new database  error : ${err.message}`;

      logger.error(msg);

      return res.status(200).send({
        errors: [{
          msg: msg
        }]
      });
    });


    res.status(200).send({
      "success": [{
        "msg": "You've created the organization successfully.",
        "org_public_id": org_id.public_id,
        "orgDataBaseName": org_database
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    return res.status(200).send({
      "errors": [{
        "msg": msg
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
  let org_public_id = req.body.org_public_id;
  let org = await getOrgPubKey(org_public_id);
  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }
  // create organization
  Org.update({
    name: req.body.name,
    status_id: req.body.status_id
  }, {
    where: {
      id: org.id
    }
  }).then(async orgD => {
    let org_types = req.body.org_type_id;
    let orgTypeIds = [];

    if (org_types.length > 0) {
      org_types.map((type_id, index) => {
        orgTypeIds.push({
          organization_id: org.id,
          org_type_id: type_id,
          status_id: '1'
        });
      });
      await OrgTypeRel.destroy({
        where: {
          organization_id: org.id
        }
      }).then(async planF => {
        await OrgTypeRel.bulkCreate(orgTypeIds);
      });
    }

    await OrgApi.update({
      api_id: req.body.api_id,
    }, {
      where: {
        organization_id: org.id
      }
    });

    res.status(200).send({
      "success": [{
        "msg": "You've updated the organization successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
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

  // create organization
  Org.update({
    status_id: '3'
  }, {
    where: {
      public_id: req.body.org_public_id
    }
  }).then(org => {
    res.status(200).send({
      "success": [{
        "msg": "You've delete the organization successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    return res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.view = async (req, res) => {
  // view organization
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  let org_public_id = req.body.org_public_id;
  let org = await getOrgPubKey(org_public_id);
  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  const data = {};

  const sql = `SELECT org.name, org.public_id, org.logo, org.subscription_plan_id, org.org_subscription_id, org.status_id,org.created_at,org.updated_at,
   statuses.status as status_type, statuses.id as statuses_id,
  sub_plan.name as subscription_plan_name

  FROM organizations as org 

  JOIN statuses ON statuses.id = org.status_id
  LEFT JOIN subscription_plans as sub_plan ON sub_plan.id = org.subscription_plan_id
  where org.public_id =:public_id `;
  db.sequelize.query(sql, {
    replacements: {
      public_id: org_public_id
    },
    type: db.sequelize.QueryTypes.SELECT
  }).then(async organization => {
    data.org = await organization;
    data.subsPlanList = await getSubPlanList(organization[0].subscription_plan_id);

    const sql2 = `SELECT api_masters.id, api_masters.api_name as name
  FROM api_masters
  LEFT JOIN org_apis ON org_apis.api_id = api_masters.id
  where org_apis.organization_id =:organization_id `;
    await db.sequelize.query(sql2, {
      replacements: {
        organization_id: org.id
      },
      type: db.sequelize.QueryTypes.SELECT
    }).then(async (api_master) => {
      data.api_master = await api_master;
    });

    const sql3 = `SELECT org_types.id, org_types.name
  FROM org_types
  JOIN org_type_rels ON org_type_rels.org_type_id = org_types.id
  where org_type_rels.organization_id =:organization_id `;
    await db.sequelize.query(sql3, {
      replacements: {
        organization_id: org.id
      },
      type: db.sequelize.QueryTypes.SELECT
    }).then(async (org_types) => {
      data.org_types = await org_types;
    })


    res.status(200).send(data);
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.list = (req, res) => {
  //organization list
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  let limit = req.query.limit,
    offset = req.query.offset;

  var search_keyword = '';
  var search_query = '';

  var replacement = {
    offset: parseInt(offset),
    limit: parseInt(limit)
  };
  var count_replacement = {};

  if (req.query.org_name) {
    let org_name = req.query.org_name;
    search_query = `AND(org.name LIKE :org_name)`;
    replacement.org_name = '%' + org_name + '%';
    replacement.count_replacement = '%' + org_name + '%';
  }
  if (req.query.id) {
    let id = parseInt(req.query.id);
    search_query = search_query.concat(` AND org.masking_id =:id`);
    replacement.id = id;
    count_replacement.id = id;
  }



  const sql = `SELECT org.name, org.public_id, org.masking_id as org_masking_id, org.org_type_id, org.logo, org.subscription_plan_id, org.org_subscription_id, org.status_id,org.created_at,org.updated_at,

  statuses.status as status_type, statuses.id as statuses_id,
  sub_plan.name as subscription_plan_name, api_masters.api_name as erp_name,
  (select phone_no from users where organization_id = org.id AND status_id != '3'
    and user_type_id =2 order by id asc limit 1) as admin_phone_number
 
  FROM organizations as org 
  JOIN statuses ON statuses.id = org.status_id
  LEFT JOIN subscription_plans as sub_plan ON sub_plan.id = org.subscription_plan_id
  LEFT JOIN org_apis ON org_apis.organization_id = org.id
  LEFT JOIN api_masters ON api_masters.id = org_apis.api_id

  WHERE org.status_id !='3'  ${search_query}
  ORDER BY org.id DESC
  LIMIT :limit OFFSET :offset`;

  db.sequelize.query(sql, {
    replacements: replacement,
    type: db.sequelize.QueryTypes.SELECT
  }).then(async organization => {
    /***:- toal count -:****/
    const sql = `SELECT count(org.id) as total_count 
  FROM organizations as org 
  JOIN statuses ON statuses.id = org.status_id
  LEFT JOIN subscription_plans as sub_plan ON sub_plan.id = org.subscription_plan_id
  LEFT JOIN org_apis ON org_apis.organization_id = org.id
  LEFT JOIN api_masters ON api_masters.id = org_apis.api_id

  WHERE org.status_id !='3'  ${search_query}`;

    db.sequelize.query(sql, {
      replacements: replacement,
      type: db.sequelize.QueryTypes.SELECT
    }).then((org_count) => {
      res.status(200).send({
        org: organization,
        query: {
          total_count: org_count[0].total_count
        }
      });
    });

  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.locationList = async (req, res) => {
  // location list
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

  Location.findAll({
    attributes: ['public_id', [db.sequelize.fn('concat', db.sequelize.col('city'), '_', db.sequelize.col('zip_code')), 'address']]
  }, {
    where: {
      organization_id: org.id,
    }
  }).then(locLis => {
    res.status(200).send({
      loc: locLis
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.subscriptionAssign = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  const now = new Date();
  let subscription_plan_id = req.body.subscription_plan_id;
  let org_sub = {
    org_location_id: 0,
    subscription_type: 1,
    strat_date: date.format(now, 'YYYY-MM-DD'),
    end_date: date.format(date.addMonths(now, 1), 'YYYY-MM-DD'),
    status_id: '1',
    subscription_plan_id: subscription_plan_id
  };

  let org = await getOrgPubKey(req.body.org_public_id);
  if (org) {
    org_sub.organization_id = org.id;
  }
  let sub = await getSubPlan(req.body.subscription_plan_id);
  if (sub) {
    org_sub.prices = sub.monthly_price;
  }

  // create organization subscription plan
  OrgSubscription.create(org_sub).then(org_sub_id => {
    Org.update({
      org_subscription_id: org_sub_id.id,
      subscription_plan_id: subscription_plan_id,
    }, {
      where: {
        id: org.id
      }
    }).then(org => {
      res.status(200).send({
        "success": [{
          "msg": "You've updated the organization subscription plan successfully."
        }]
      });
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.validate = (method) => {
  switch (method) {
    case 'create': {
      return [
        check('name').not().isEmpty().withMessage("Please enter address."),
        check('org_type_id').not().isEmpty().withMessage("Please provide organization type."),
        check('status_id').not().isEmpty().withMessage("Please provide organization status."),

        check('api_id').not().isEmpty().withMessage("Please provide organization api."),

        check('first_name').not().isEmpty().withMessage("Please enter first name."),
        check('last_name').not().isEmpty().withMessage("Please enter last name."),
        check('email').not().isEmpty().withMessage("Please enter email.").isEmail()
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
        check('phone_no').not().isEmpty().withMessage("Please enter phone number.")
      ]
    }
    case 'update': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('org_type_id').not().isEmpty().withMessage("Please provide organization type."),
        check('status_id').not().isEmpty().withMessage("Please provide organization status.")
      ]
    }
    case 'view': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ]
    }
    case 'delete': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ]
    }
    case 'list': {
      return [
        check('limit').not().isEmpty().withMessage("limit is required"),
        check('offset').not().isEmpty().withMessage("offset is required")
      ]
    }
    case 'locationList': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ]
    }
    case 'subscriptionAssign': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('subscription_plan_id').not().isEmpty().withMessage("Please provide subscription plan.")
      ]
    }
  }
}