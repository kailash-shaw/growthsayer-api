const db = require("../models");
const Op = db.Sequelize.Op;

const Meta = db.Meta;

const logger = require("../helpers/logging");

const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

exports.list = async (req, res) => {
  //meta list
  Meta.findAll({
    where: {
      status_id: {
        [Op.eq]: '1'
      }
    }
  }).then(meta => {
    return res.status(200).send({
      metas: meta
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



exports.validate = (method) => {
  switch (method) {
    case 'locationList': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ];
    }
  }
}