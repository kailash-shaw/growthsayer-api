const csv = require('csv');
const orgConnection = require("../../models/org_models");

const db = require("../../models");


const {
  randomString,
  zeroPad,
  trimObj
} = require("../../helpers/crypto.helper");


const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

const {
  getOrgPubKey
} = require("../../helpers/user.helper");

const {
  userLog
} = require('../../helpers/logger.helper');

const logger = require("../../helpers/logging");

const Op = db.Sequelize.Op;


exports.import = async (req, res, next) => {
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

  if (!req.file) {
    res.status(200).json({
      errors: [{
        msg: "Please select csv file."
      }]
    });
    return;
  }

  var file = req.file;
  let mimetype = ['text/plain',
    'text/x-csv',
    'application/vnd.ms-excel',
    'application/csv',
    'application/x-csv',
    'text/csv',
    'text/comma-separated-values',
    'text/x-comma-separated-values',
    'text/tab-separated-values', 'application/octet-stream'
  ];
  if ((mimetype.includes(file.mimetype))) {
    //cb(null, true);
  } else {
    res.status(200).json({
      errors: [{
        msg: 'Only .csv format allowed!',
        fileType: file.mimetype
      }]
    });
    return;
  }

  let header = ['VendorName', 'ContactName', 'ContactEmail', 'ContactNumber', 'Website', 'Address', 'Address2', 'City', 'State', 'Zip'];

  const {
    orgDistributor,
    sequelize
  } = orgConnection(org.db_name);

  try {
    const myFile = req.file;
    let csvData = [];
    const csv_data = () => new Promise(async (resolve, reject) => {
      await csv.parse(myFile.buffer.toString('utf-8'), {
        auto_parse: true,
        columns: true,
      }, (error, data) => {
        if (error) {
          reject(error)
        }

        if (data.length > 0) {
          let new_header = Object.keys(data[0]);
          new_header.map(async (d, i) => {
            let pp = await header[i];
            if (d.trim() != pp.trim()) {
              res.status(200).json({
                errors: [{
                  msg: `The column name of sample download file should be remain same.`
                }]
              });
              reject(`The column name of sample download file should be remain same.`);
              return;
            }
          });
        }
        let cData = [];
        data.map(async v => {
          /***:- Remove space from csv column -:***/
          if (v) {
            v = trimObj(v);
          }

          cData.push({
            organization_id: org.id,
            public_id: randomString(10),
            distributor_name: v.VendorName,
            contact_name: v.ContactName,
            email: v.ContactEmail,
            phone_number: v.ContactNumber,
            website: v.Website,
            address: v.Address,
            address2: v.Address2,
            city: v.City,
            state: v.State,
            zip: v.Zip,
            status_id: '1'
          });
        })
        resolve(cData);
      })
    });
    await csv_data().then(async (data) => {
      csvData = await data;
      console.log('csvData', csvData);
      //Get unique array values using array[] helper
      const uniqueArr = [...new Set(csvData.map((data) => {
        data.distributor_name
        return data;
      }))];
      console.log('uniqueArr', uniqueArr);
      let dataImport = new Promise(async (resolve, reject) => {
        /***:- Insert new location -:****/
        for (let index = 0; index < uniqueArr.length; index++) {
          const element = uniqueArr[index];

          await orgDistributor.findOne({
            where: {
              "distributor_name": uniqueArr[index].distributor_name
            }
          }).then(async (result) => {
            if (!result) {
              //create distributor
              await orgDistributor.create(uniqueArr[index]).then(async (dis) => {

                //set distributor masking id
                let masking_id = `${org.masking_id}VEN${zeroPad(dis.id,5)}`;
                await sequelize.query(`UPDATE org_distributors SET masking_id = '${masking_id}' WHERE id = ${dis.id}`).then((update_loc) => {
                  if (update_loc) {
                    console.log('new inserted distributor id : ' + dis.id);
                  }
                }).catch((err) => {
                  console.log('distributor update error : ' + err.message);
                });
              }).catch((err) => {
                console.log('distributor create error :', err.message);
              });
            } else {
              console.log('Duplicate  distributor data :', uniqueArr[index]);
            }
          });

        }

        resolve(1);
      });

      let logMsg = {
        public_key: false,
        user_id: req.user_id,
        page_id: 18,
        event: 'Visit',
        detail: 'Import Vendor',
        logger_text: 'One user imported vendor',
        errorType: 'success'
      }
      await userLog(logMsg);

      return res.status(200).send({
        "success": [{
          "msg": "You've imported the distributor data successfully."
        }]
      });

    });
  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} -  vendor import error : ${ JSON.stringify(error)}`;
    logger.error(msg);
    next(error)
  }
}


exports.create = async (req, res) => {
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

  const Distributor = orgConnection(`${org.db_name}`).orgDistributor;

  Distributor.create({
    organization_id: org.id,
    public_id: randomString(10),

    distributor_name: req.body.distributor_name,
    website: req.body.website,
    address: req.body.address,
    address2: req.body.address2,
    city: req.body.city,
    state: req.body.state,
    zip: req.body.zip,
    contact_name: req.body.contact_name,
    email: req.body.email,
    phone_number: req.body.phone_number,
    status_id: req.body.status_id
  }).then(async dis => {

    let masking_id = `${org.masking_id}VEN${zeroPad(dis.id,5)}`;
    await orgConnection(`org${org.id}`).sequelize.query(`UPDATE org_distributors SET masking_id = '${masking_id}' WHERE id = ${dis.id}`);

    let logMsg = {
      public_key: false,
      user_id: req.user_id,
      page_id: 17,
      event: 'Visit',
      detail: 'Create vendor',
      logger_text: 'One user create vendor',
      errorType: 'success'
    }
    await userLog(logMsg);

    res.status(200).send({
      "success": [{
        "msg": "You've created the distributor successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  vendor create error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": err.message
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
  const Distributor = orgConnection(`${org.db_name}`).orgDistributor;

  Distributor.update({
    distributor_name: req.body.distributor_name,
    website: req.body.website,
    address: req.body.address,
    address2: req.body.address2,
    city: req.body.city,
    state: req.body.state,
    zip: req.body.zip,
    contact_name: req.body.contact_name,
    email: req.body.email,
    phone_number: req.body.phone_number,
    status_id: req.body.status_id
  }, {
    where: {
      id: req.body.id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've updated the distribution successfully."
      }]
    });
  }).catch(err => {
    res.status(200).send({
      "errors": [{
        "msg": err.message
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
  let org = await getOrgPubKey(req.body.org_public_id);
  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  var db_name = `${org.db_name}`;

  const Distributor = orgConnection(`${db_name}`).orgDistributor;
  Distributor.findOne({
    where: {
      id: req.body.id
    }
  }).then(distributor => {
    res.status(200).send({
      dist: distributor
    });
  }).catch(err => {

    let msg = `${process.env.SERVER_VERSION} -  view error: ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.list = async (req, res) => {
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

  var db_name = `${org.db_name}`;

  let limit = req.query.limit,
    offset = req.query.offset;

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
    search_query = `AND dist.distributor_name LIKE :name`;
    replacement.name = '%' + name + '%';
    count_replacement.name = '%' + name + '%';
  }
  if (req.query.id) {
    let id = req.query.id;
    search_query = search_query.concat(` AND dist.masking_id LIKE :id`);
    replacement.id = '%' + id + '%';
    count_replacement.id = '%' + id + '%';
  }


  let sort_by = "dist.id";
  let sort_type = "asc";


  if (req.query.sort_by) {
    let sortBy = req.query.sort_by;

    if (sortBy == "masking_id") {
      sort_by = "dist.masking_id";
    } else if (sortBy == "distributor_name") {
      sort_by = "dist.distributor_name";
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

  const {
    orgDistributor,
    sequelize
  } = orgConnection(`${db_name}`);

  const sql = `SELECT   dist.*
  FROM ${db_name}.org_distributors as dist
  WHERE dist.organization_id =:org_id and dist.status_id != '3'  ${search_query}
  ORDER BY  ${sort_by}  ${sort_type} 
  LIMIT :limit OFFSET :offset`;
  sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async distList => {

    const sql = `SELECT   count(dist.id) as total_count
  FROM ${db_name}.org_distributors as dist
  WHERE dist.organization_id =:org_id and dist.status_id != '3'  ${search_query}`;
    sequelize.query(sql, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async dist_count => {
      res.status(200).send({
        dist: await distList,
        total_count: await dist_count[0].total_count
      });
    }).catch(err => {
      res.status(200).send({
        "errors": [{
          "msg": err.message
        }]
      });
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  list error: ${err.message}`;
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
  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  const Distributor = orgConnection(`${org.db_name}`).orgDistributor;
  Distributor.update({
    status_id: '3'
  }, {
    where: {
      id: req.body.id
    }
  }).then(loc => {
    res.status(200).send({
      "success": [{
        "msg": "You've delete the distribution successfully."
      }]
    });
  }).catch(err => {

    let msg = `${process.env.SERVER_VERSION} -  delete error: ${err.message}`;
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
    case 'import': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ]
    }
    case 'create': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('distributor_name').not().isEmpty().withMessage("Please enter distributor name."),

        check('status_id').not().isEmpty().withMessage("Please select distributor status.")
      ]
    }
    case 'update': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('id').not().isEmpty().withMessage("Please provide distribution  id."),

        check('distributor_name').not().isEmpty().withMessage("Please enter distributor name."),
        check('status_id').not().isEmpty().withMessage("Please select distributor status.")
      ]
    }
    case 'view': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('id').not().isEmpty().withMessage("Please provide distribution  id.")
      ]
    }
    case 'delete': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('id').not().isEmpty().withMessage("Please provide distribution id.")
      ]
    }
    case 'list': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('limit').not().isEmpty().withMessage("limit is required"),
        check('offset').not().isEmpty().withMessage("offset is required")
      ]
    }
  }
}