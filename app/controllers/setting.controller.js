const db = require("../models");
const Op = db.Sequelize.Op;
const sequelize = db.sequelize;
const Setting = db.Setting;
const Organization = db.organization;
const date = require('date-and-time');
const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

const logger = require("../helpers/logging");


exports.update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  var id = req.body.id;
  var value = req.body.value;

  /***:- Checking values of id 2 and 3 -:***/
  if (id == 2 || id == 3) {
    let value_checking = await grlsValue(req);
    if (!value_checking) {
      res.status(200).json({
        errors: [{
          msg: `The value of "Forecast Horizon Weeks" always greater than and equal to "RO Lead Time".`
        }]
      });
      return;
    }
  }



  // create organization
  await Setting.update({
    value: value
  }, {
    where: {
      id: id
    }
  }).then(async orgD => {

    res.status(200).send({
      "success": [{
        "msg": "You've updated the setting successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};


let grlsValue = (req) => {
  return new Promise(async (resolve, reject) => {
    var id = req.body.id;
    var val = req.body.value;
    var old_id_val = 0;
    let chk_id = 0;

    if (id == 2) {
      chk_id = id + 1;
    } else if (id == 3) {
      chk_id = id - 1;
    }

    /***:- Set old value -:***/
    await Setting.findOne({
      where: {
        id: chk_id
      }
    }).then(async old_sett => {
      if (old_sett) {
        old_id_val = parseInt(old_sett.value);
      }
    });


    if (id == 2) {
      if (val >= old_id_val) {
        resolve(true);
      } else {
        resolve(false);
      }
    }
    if (id == 3) {
      if (old_id_val >= val) {
        resolve(true);
      } else {
        resolve(false);
      }
    }

  });
}


exports.view = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  var limit = req.query.limit;
  var offset = req.query.offset;

  const sql = `select *
  FROM settings
  WHERE id =:id`;

  db.sequelize.query(sql, {
    replacements: {
      id: req.body.id,
      offset: parseInt(offset),
      limit: parseInt(limit)
    },
    type: db.sequelize.QueryTypes.SELECT
  }).then(async setting => {

    res.status(200).send({
      setingList: setting
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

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

  var limit = req.query.limit;
  var offset = req.query.offset;

  const sql = `select *
  FROM settings
  WHERE status_id != '3'
  ORDER BY id ASC
  LIMIT :limit OFFSET :offset`;

  db.sequelize.query(sql, {
    replacements: {
      offset: parseInt(offset),
      limit: parseInt(limit)
    },
    type: db.sequelize.QueryTypes.SELECT
  }).then(async setting => {

    res.status(200).send({
      settingList: setting
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};


exports.createByValue = async (req, res) => {


  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }


  // create organization
  Setting.create({
    name: req.body.name,
    value: req.body.value,
    status_id: req.body.status_id
  }).then(async set_data => {
    await Organization.findAll({
      where: {
        status_id: {
          [Op.ne]: '3'
        }
      },
      attributes: ['db_name'],
      raw: true
    }).then(db_name => {
      db_name.forEach(async element => {
        let created_at = date.format(new Date(), 'YYYY-MM-DD HH:mm:ss');
        await sequelize.query(`INSERT INTO ${element.db_name}.org_settings(id, name,value,status_id,created_at) values (${set_data.id},'${set_data.name}','${set_data.value}','${set_data.status_id}','${created_at}') `);
      });
    }).catch(err => {
      let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

      logger.error(msg);

      res.status(200).send({
        errors: [{
          msg: msg
        }]
      });
    });


    res.status(200).send({
      "success": [{
        "msg": "You've created the setting successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};


exports.createByID = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  var setting_id = req.body.setting_id;
  console.log('ids', setting_id);

  await Setting.findAll({
    where: {
      id: {
        [Op.in]: setting_id
      }
    }
  }).then(async set_data => {
    if (set_data.length == 0) {
      res.status(200).json({
        errors: [{
          msg: "Setting data not found."
        }]
      });
      return;
    }
    await Organization.findAll({
      where: {
        status_id: {
          [Op.ne]: '3'
        }
      },
      attributes: ['db_name'],
      raw: true
    }).then(db_name => {
      db_name.forEach(async element => {
        set_data.forEach(async data => {
          let created_at = date.format(new Date(), 'YYYY-MM-DD HH:mm:ss');
          await sequelize.query(`INSERT IGNORE INTO ${element.db_name}.org_settings(id, name,value,status_id,created_at) values (${data.id},'${data.name}','${data.value}','${data.status_id}','${created_at}') `);
        });
      });
    }).catch(err => {
      let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

      logger.error(msg);
      res.status(200).send({
        errors: [{
          msg: msg
        }]
      });
    });


    return res.status(200).send({
      "success": [{
        "msg": "You've created the setting successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

    logger.error(msg);

    return res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.alter = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }


  /*,
  id: {
    [Op.in]: [1, 2, 3]
  }*/
  var sql = req.body.alter;
  await Organization.findAll({
    where: {
      status_id: {
        [Op.ne]: '3'
      }
    },
    attributes: ['db_name'],
    raw: true
  }).then(db_name => {
    db_name.forEach(async element => {
      let db_name = element.db_name;
      let alter = sql.replace(/replaceDB/gi, db_name);
      console.log(alter);
      await sequelize.query(`${alter}`);
    });
    res.status(200).send({
      "success": [{
        "msg": "You've alter the DB successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};


exports.between = async (req, res) => {

  /*{
    "db_name":["ogr5"],
    "alter": "drop database replaceDB"
  }*/

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  var sql = req.body.alter;
  var between = req.body.between;

  if (between.length != 2) {
    res.status(200).json({
      errors: 'The between vaule count should be equal to 2'
    });
    return;
  }


  await Organization.findAll({
    where: {
      status_id: {
        [Op.ne]: '3'
      },
      id: {
        [Op.between]: between
      }
    },
    attributes: ['db_name'],
    raw: true
  }).then(db_name => {
    db_name.forEach(async element => {
      let db_name = element.db_name;
      let alter = sql.replace(/replaceDB/gi, db_name);
      console.log(alter);
      await sequelize.query(`${alter}`);
    });
    res.status(200).send({
      "success": [{
        "msg": "You've alter the DB successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

    logger.error(msg);

    res.status(200).send({
      errors: [{
        msg: msg
      }]
    });
  });
};


exports.dropDb = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  var sql = req.body.alter;
  var db_name = req.body.db_name;

  if (!db_name.length) {
    res.status(200).json({
      errors: 'Please provide database name'
    });
    return;
  }

  db_name.forEach(async element => {
    let db_name = element;
    let alter = sql.replace(/replaceDB/gi, db_name);

    await sequelize.query(`${alter}`).catch(err => {

      let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;

      logger.error(msg);
    });
  });
  res.status(200).send({
    "success": [{
      "msg": "Database droppd successfully."
    }]
  });
};
exports.validate = (method) => {
  switch (method) {
    case 'createByValue': {
      return [
        check('name').not().isEmpty().withMessage("Please enter the setting name."),
        check('value').not().isEmpty().withMessage("Please enter the setting value."),
        check('status_id').not().isEmpty().withMessage("Please provide setting status.")
      ];
    }
    case 'createByID': {
      return [
        check('setting_id').not().isEmpty().withMessage("Please provide setting id.")
      ];
    }
    case 'update': {
      return [
        check('id').not().isEmpty().withMessage("Please provide organization public id."),
        check('value').not().isEmpty().withMessage("Please enter the setting value.")
      ];
    }
    case 'list': {
      return [
        //check('id').not().isEmpty().withMessage("Please provide organization public id.")
      ];
    }
    case 'view': {
      return [
        check('id').not().isEmpty().withMessage("Please provide setting id.")
      ];
    }
    case 'dropDb': {
      return [
        check('db_name').not().isEmpty().withMessage("Please provide db name.")
      ];
    }
    case 'between': {
      return [
        check('between').not().isEmpty().withMessage("Please provide between value in array.")
      ];
    }
    case 'alter': {
      return [
        check('alter').not().isEmpty().withMessage("Please provide alter value.")
      ];
    }
  }
}