const db = require("../models");
const Op = db.Sequelize.Op;

const SubscriptionPlan = db.SubscriptionPlan;
const SubPlanFeature = db.SubscriptionPlanFeature;

const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

const {
  getSubPlanList
} = require("../helpers/subscription.helper");

const logger = require("../helpers/logging");

exports.create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  let data = {
    name: req.body.name,
    monthly_price: req.body.monthly_price,
    status_id: req.body.status_id
  };
  if (req.body.description) {
    data.description = req.body.description;
  }

  SubscriptionPlan.create(data).then(async plan => {
    let features = req.body.features;
    let planFeature = [];

    if (features.length > 0) {
      features.map(feature => {
        planFeature.push({
          feature_id: feature,
          plan_id: plan.id
        });
      });
    }
    await SubPlanFeature.bulkCreate(planFeature).then(planF => {
      res.status(200).send({
        "success": [{
          "msg": "You've created the subscription plan successfully."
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

exports.update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  let data = {
    name: req.body.name,
    monthly_price: req.body.monthly_price,
    status_id: req.body.status_id
  };
  if (req.body.description) {
    data.description = req.body.description;
  }
  let sub_plan_id = req.body.sub_plan_id;

  SubscriptionPlan.update(data, {
    where: {
      id: sub_plan_id
    }
  }).then(async plan => {
    let features = req.body.features;
    let planFeature = [];

    if (features.length > 0) {
      features.map(feature => {
        planFeature.push({
          feature_id: feature,
          plan_id: sub_plan_id
        });
      });
      await SubPlanFeature.destroy({
        where: {
          plan_id: sub_plan_id
        }
      }).then(async planF => {
        await SubPlanFeature.bulkCreate(planFeature).then(planF => {
          /* res.status(200).send({
             "success": [{
               "msg": "You've created the subscription plan successfully."
             }]
           });*/
        });
      });
    }

    res.status(200).send({
      "success": [{
        "msg": "You've updated the subscription plan successfully."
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

exports.view = async (req, res) => {

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  let sub_plan_id = req.body.sub_plan_id;

  SubscriptionPlan.findAll({
    where: {
      id: sub_plan_id
    },
  }).then(async subPlan => {


    const sql = `SELECT  SF.id, SF.name

  FROM subscription_features as SF
  INNER JOIN subscription_plans_features as SPF ON SF.id = SPF.feature_id
  
  WHERE SPF.plan_id =:plan_id and SF.status_id != '3'`;
    db.sequelize.query(sql, {
      replacements: {
        plan_id: sub_plan_id
      },
      type: db.sequelize.QueryTypes.SELECT
    }).then(feature => {
      let subF = [];
      subPlan.map(plan => {
        let d = plan.dataValues;
        d.features = feature;
        subF.push(d);
      });
      res.status(200).send({
        "SubscriptionPlan": subF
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

exports.list = async (req, res) => {

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }


  let subPlanList = await getSubPlanList('all');

  return res.status(200).send({
    "SubscriptionPlan": subPlanList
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
  Location.update({
    status_id: '3'
  }, {
    where: {
      public_id: req.body.loc_public_id
    }
  }).then(loc => {
    res.status(200).send({
      "success": [{
        "msg": "You've delete the location successfully."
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

exports.validate = (method) => {
  switch (method) {
    case 'create': {
      return [
        check('name').not().isEmpty().withMessage("Please enter subscription plan name."),
        check('monthly_price').not().isEmpty().withMessage("Please enter monthly price.")
        .isFloat().withMessage('A price value must be an integer.'),
        check('status_id').not().isEmpty().withMessage("Please select subscription status.")
      ];
    }
    case 'update': {
      return [
        check('sub_plan_id').not().isEmpty().withMessage("Please provide subscription plan id."),
        check('name').not().isEmpty().withMessage("Please enter subscription plan name."),
        check('monthly_price').not().isEmpty().withMessage("Please enter monthly price.")
        .isFloat().withMessage('A price value must be an integer.'),
        check('status_id').not().isEmpty().withMessage("Please select subscription status.")
      ];
    }
    case 'view': {
      return [
        check('sub_plan_id').not().isEmpty().withMessage("Please provide subscription plan id.")
      ];
    }
    case 'delete': {
      return [
        check('sub_plan_id').not().isEmpty().withMessage("Please provide subscription plan id."),
      ];
    }
    case 'list': {
      return [
        // check('offset').not().isEmpty().withMessage("offset is required")
      ];
    }
  }
};