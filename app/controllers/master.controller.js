const db = require("../models");
const Op = db.Sequelize.Op;

const OrgType = db.orgType;
const UserType = db.userType;
const Country = db.Country;
const SubscriptionFeature = db.SubscriptionFeature;
const ApiMaster = db.ApiMaster;

const logger = require("../helpers/logging");

exports.allMasterData = async (req, res) => {
  let masterData = {};

  masterData.import_type = [{
      type: "bottom_up_forcasts"
    },
    {
      type: "top_down_forcasts"
    }
  ];

  /***:- get all organization type -:***/
  await OrgType.findAll({
    where: {
      status_id: {
        [Op.eq]: '1'
      }
    },
    attributes: ['id', 'name']
  }).then(org_type => {
    masterData.orgType = org_type;
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });

  /***:- get all user type -:***/
  await UserType.findAll({
    where: {
      [Op.and]: [{
        status_id: '1'
      }, {
        id: {
          [Op.ne]: '1'
        }
      }]

    },
    attributes: ['id', 'name']
  }).then(user_type => {
    masterData.userType = user_type;
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });

  /***:- get all country list -:***/
  await Country.findAll({
    where: {
      status_id: '1'
    },
    attributes: ['id', 'name']
  }).then(country => {
    masterData.countryList = country;
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });

  /***:- get all subscription feature list -:***/
  await SubscriptionFeature.findAll({
    where: {
      status_id: '1'
    },
    attributes: ['id', 'name']
  }).then(sub_feature => {
    masterData.subscriptionFeatures = sub_feature;
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);
    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
  /***:- get all api master list -:***/
  await ApiMaster.findAll({
    where: {
      status_id: '1'
    },
    attributes: ['id', ['api_name', 'name']]
  }).then(api_master => {
    masterData.apiMasters = api_master;
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
  res.status(200).send(masterData);

};