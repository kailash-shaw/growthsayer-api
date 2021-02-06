const db = require("../../models");
const GSetting = db.Setting;
const orgConnection = require("../../models/org_models");

const {
  getOrgPubKey
} = require("../../helpers/user.helper");

const logger = require("../../helpers/logging");

const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

let getOrgSettingById = async (db_name, id) => {

  const Setting = orgConnection(`${db_name}`).orgSetting;

  return new Promise(async (resolve, reject) => {
    /***:- Find organizationLocation id -:****/
    await Setting.findOne({
      where: {
        id: id
      }
    }).then((result) => {
      resolve(result);
    }).catch((err) => {

      let msg = `${process.env.SERVER_VERSION} -  org product  id find  error : ${err.message}`;

      logger.error(msg);

      console.log(msg);
      reject(msg);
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
  var Setting = orgConnection(`${ org.db_name }`).orgSetting;

  await GSetting.findAll({
    where: {
      status_id: '1'
    },
    raw: true
  }).then(async (result) => {
    /***:- get org list -:****/
    await Setting.findAll({
      raw: true
    }).then(async (sett) => {
      res.status(200).send({
        settingList: await result,
        orgSettingList: await sett
      });

    }).catch((err) => {
      let msg = `${process.env.SERVER_VERSION} -  org product  id find error : ${err.message}`;

      logger.error(msg);

      console.log(msg);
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


exports.view = async (req, res) => {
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

  await GSetting.findOne({
    where: {
      id: req.body.id
    },
    raw: true
  }).then(async (result) => {
    if (result) {
      await getOrgSettingById(org.db_name, result.id).then(async (rel) => {
        if (rel) {
          result.value = await rel.value;
        }
        return result;
      }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} - org product  id find error : ${err.message}`;

        logger.error(msg);

        console.log(msg);
      });
    }
    res.status(200).send({
      setting: await result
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

  let org = await getOrgPubKey(req.body.org_public_id);
  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }
  var id = req.body.id;
  var val = req.body.value;
  const Setting = orgConnection(`${org.db_name}`).orgSetting;

  /***:- Checking values of id 2 and 3 -:***/
  if (id == 2 || id == 3) {
    let value_checking = await grlsValue(req, Setting);
    if (!value_checking) {
      res.status(200).json({
        errors: [{
          msg: `The value of "Forecast Horizon Weeks" always greater than and equal to "RO Lead Time".`
        }]
      });
      return;
    }
  }

  await getOrgSettingById(org.db_name, id).then(async (rel) => {
    //update 
    if (rel) {
      await Setting.update({
        value: val
      }, {
        where: {
          id: id
        }
      }).then(async orgD => {
        res.status(200).send({
          "success": [{
            "msg": "You've updated the organization setting successfully."
          }]
        });
      }).catch(err => {
        let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

        logger.error(msg);

        res.status(200).send({
          "errors": [{
            "msg": err.message
          }]
        });
      });
    } else {
      //insert
      await GSetting.findOne({
        where: {
          id: id
        }
      }).then(async (result) => {
        let data = {};
        data.value = val;
        if (result) {
          data.id = result.id;
          data.name = result.name;
          data.status_id = result.status_id;
        };
        await Setting.create(data).then(async orgD => {
          res.status(200).send({
            "success": [{
              "msg": "You've updated the organization setting successfully."
            }]
          });
        });

      }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

        logger.error(msg);
        res.status(200).send({
          "errors": [{
            "msg": msg
          }]
        });
      });
    }
  });
};

//check greater and less id value
let grlsValue = (req, Setting) => {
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
        old_id_val = parseInt(old_sett.value)
      } else {
        await GSetting.findOne({
          where: {
            id: id
          }
        }).then(async (result) => {
          old_id_val = parseInt(result.value)
        })
      }
    })


    if (id == 2) {
      if (val >= old_id_val) {
        resolve(true);
      } else {
        resolve(false);
      }
    } else if (id == 3) {
      if (val <= old_id_val) {
        resolve(true);;
      } else {
        resolve(false);
      }
    }

  });
}

exports.validate = (method) => {
  switch (method) {
    case 'list': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ];
    }

    case 'update': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('id').not().isEmpty().withMessage("Please provide organization public id."),
        check('value').not().isEmpty().withMessage("Please enter the setting value.")
      ];
    }

    case 'view': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('id').not().isEmpty().withMessage("Please provide organization public id.")
      ];
    }
  }
}