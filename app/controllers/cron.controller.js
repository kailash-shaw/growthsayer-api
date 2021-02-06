const Sequelize = require("sequelize");
const csv = require('csv');

const config = require("../config/db.config.js");
const {
  sendMail
} = require("../helpers/user.helper");

const {
  uploadImage,
  corpImage,
  deleteGCFile

} = require('../helpers/image.helper');

const db = require("../models");
const Op = db.Sequelize.Op;
const OrgType = db.orgType;

const orgdb = require("../middleware/orgdb")
test1 = require("../org_models/test.model")



exports.mailTest = async (req, res) => {

  let mail_content = {
    to: "souvik@karmicksolutions.com",
    user_name: "Souvik Das",
    subject: "test mail",
    message: "How are you."
  };
  await sendMail(mail_content);
  res.status(200).send({
    "mesage": "mailsend"
  });
};

// upload image
exports.imageTest = async (req, res, next) => {

  try {
    const myFile = req.file
    const imageUrl = await uploadImage(myFile)
    res
      .status(200)
      .json({
        message: "Upload was successful",
        data: imageUrl
      })
  } catch (error) {
    next(error)
  }
}

exports.csvBuffer = async (req, res, next) => {

  try {
    const myFile = req.file
    //const imageUrl = await uploadImage(myFile)

    csv.parse(myFile.buffer.toString('utf-8'), {
      auto_parse: true,
      columns: true,
    }, (error, data) => {
      //console.log(data)
      data.map(v => {
        console.log(v.classID)

      })

    })

    res
      .status(200)
      .json({
        message: "Upload was successful",
        //data: imageUrl
      })
  } catch (error) {
    next(error)
  }
}

exports.multiDatabaseTest = async (req, res) => {

  let masterData = {};

  sequelize = orgdb.org_connection('org1');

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
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });

  await test1.test(sequelize, Sequelize).findAll({

  }).then(test => {

    //res.status(200).send({"message": test})

    masterData.Test = test;

  }).catch(err => {
    res.status(200).send({
      errors: [{
        msg: err.message
      }]
    });
  });

  res.status(200).send({
    "message": masterData
  })


  //res.status(200).send({"message": "ok"})
}

exports.database = async (req, res) => {
  let time = Date.now();

  let conf = {
    dialect: config.dialect,
    operatorsAliases: '0',
    dialectOptions: {
      socketPath: config.SOCKET
      // socketPath: '/var/run/mysqld/mysqld.sock'
    },

    pool: {
      max: config.pool.max,
      min: config.pool.min,
      acquire: config.pool.acquire,
      idle: config.pool.idle
    },
    logging: false
  };
  //create the sequelize instance, omitting the database-name arg
  const sequelize = new Sequelize("", process.env.DB_USER, process.env.DB_PASS, conf);

  return sequelize.query(`CREATE DATABASE growth_sayer_${time};`).then(async data => {

    const sequelize1 = new Sequelize(`growth_sayer_${time}`, process.env.DB_USER, process.env.DB_PASS, conf);
    // code to run after successful creation.
    require("../models/organization.model")(sequelize1, Sequelize);

    await sequelize1.sync();


    res.status(200).send({
      "success": [{
        "msg": `You've created the user successfully.`
      }]
    });
  });
}


exports.multiExportTest = async (req, res) => {
  const orgConnection = require("../models/org_models");

  await orgConnection('').sequelize.query(`CREATE DATABASE org7;`).then(async data => {

    await orgConnection('org7').sync;

    const Country = orgConnection('org7').Country;
    let masterData = {};
    await Country.findAll({
      where: {
        status_id: '1'
      },
      attributes: ['id', 'name']
    }).then(country => {
      masterData.countryList = country;
    }).catch(err => {
      res.status(200).send({
        errors: [{
          msg: err.message
        }]
      });
    });
    console.log(masterData);
    //  res.status(200).send(masterData);



    res.status(200).send({
      "success": [{
        "msg": `You've created the organization database success.`,
        "data": masterData
      }]
    });
  });

}