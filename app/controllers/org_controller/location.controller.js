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
  getLocPubKey,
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

  let header = ['ExternalLocationID', 'LocationName', 'Address', 'City', 'State', 'Zip'];

  const {
    organizationLocation,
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
            ext_location_id: v.ExternalLocationID,
            location_name: v.LocationName,
            address: v.Address,
            city: v.City,
            state: v.State,
            country_id: 231,
            is_primary: '0',
            zip_code: v.Zip,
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
        data.location_name
        return data;
      }))];

      //console.log('uniqueArr', uniqueArr);
      let dataImport = new Promise(async (resolve, reject) => {

        for (let index = 0; index < uniqueArr.length; index++) {

          await organizationLocation.findOne({
            where: {
              location_name: uniqueArr[index].location_name,
            },
            raw: true
          }).then(async (checkLoc) => {
            if (!checkLoc) {
              //create location
              await organizationLocation.create(uniqueArr[index]).then(async (loc) => {
                let masking_id = `${org.masking_id}LOC${zeroPad(loc.id)}`;
                //update location masking id
                await sequelize.query(`UPDATE org_locations SET masking_id = '${masking_id}' WHERE id = ${loc.id}`).then((update_loc) => {
                  if (update_loc) {
                    console.log('new inserted location id : ' + loc.id);
                  }
                }).catch((err) => {
                  let msg = `${process.env.SERVER_VERSION} - loc update error : ${err.message}`;
                  logger.error(msg);

                  console.log(msg);
                });
              }).catch((err) => {
                let msg = `${process.env.SERVER_VERSION} - loc create error : ${err.message}`;
                logger.error(msg);

                console.log(msg);
              });
            } else {
              console.log('Duplicate  location data :', uniqueArr[index]);
            }
            console.log('checkLoc', checkLoc);
          }).catch(err => {
            let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;
            logger.error(msg);
            reject(msg);
          });


        }

        resolve(1);
      });

      let logMsg = {
        public_key: false,
        user_id: req.user_id,
        page_id: 13,
        event: 'Visit',
        detail: 'Import Location',
        logger_text: 'One user imported location.',
        errorType: 'success'
      }
      await userLog(logMsg);

      return res.status(200).send({
        "success": [{
          "msg": "You've imported the location data successfully."
        }]
      });

    });

  } catch (error) {

    let msg = `${process.env.SERVER_VERSION} -  location import error : ${ JSON.stringify(error)}`;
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

  const Location = orgConnection(`${org.db_name}`).organizationLocation;

  Location.create({
    organization_id: org.id,
    public_id: randomString(10),
    ext_location_id: req.body.ext_location_id,
    location_name: req.body.location_name,
    address: req.body.address,
    city: req.body.city,
    state: req.body.state,
    country_id: req.body.country_id,
    is_primary: req.body.is_primary,
    zip_code: req.body.zip_code,
    status_id: req.body.status_id,
  }).then(async loc => {

    let logMsg = {
      public_key: false,
      user_id: req.user_id,
      page_id: 12,
      event: 'Visit',
      detail: 'Location added',
      logger_text: 'One user added location',
      errorType: 'success'
    }
    await userLog(logMsg);

    let masking_id = `${org.masking_id}LOC${zeroPad(loc.id)}`;
    await orgConnection(`${org.db_name}`).sequelize.query(`UPDATE org_locations SET masking_id = '${masking_id}' WHERE id = ${loc.id}`);
    res.status(200).send({
      "success": [{
        "msg": "You've created the location successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  location add error : ${err.message}`;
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
  const Location = orgConnection(`${org.db_name}`).organizationLocation;

  Location.update({
    organization_id: org.id,
    ext_location_id: req.body.ext_location_id,
    location_name: req.body.location_name,
    address: req.body.address,
    city: req.body.city,
    state: req.body.state,
    country_id: req.body.country_id,
    is_primary: req.body.is_primary,
    zip_code: req.body.zip_code,
    status_id: req.body.status_id
  }, {
    where: {
      public_id: req.body.loc_public_id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've updated the location successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -   error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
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
  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  let loc_public_id = req.body.loc_public_id;
  var db_name = `${org.db_name}`;

  const sql = `SELECT loc.ext_location_id,loc.location_name, loc.address, loc.city, loc.state, loc.zip_code, loc.public_id as loc_public_id, country.id as country_id, country.name as country_name
  FROM ${db_name}.org_locations as loc
  INNER JOIN ${process.env.DB_DATABASE}.organizations as org  ON org.id = loc.organization_id
  LEFT JOIN ${process.env.DB_DATABASE}.countries as country ON country.id = loc.country_id
  where org.id =:org_id and loc.public_id =:loc_public_id`;
  db.sequelize.query(sql, {
    replacements: {
      org_id: org.id,
      loc_public_id: loc_public_id
    },
    type: db.sequelize.QueryTypes.SELECT
  }).then(locDetail => {
    res.status(200).send({
      loc: locDetail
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

  if (req.query.address) {
    let address = req.query.address;
    search_query = `AND concat(loc.address,' ',loc.city,' ',loc.state) LIKE :address`;
    replacement.address = '%' + address + '%';
    count_replacement.address = '%' + address + '%';
  }
  if (req.query.id) {
    let id = req.query.id;
    search_query = search_query.concat(` AND loc.masking_id LIKE :id`);
    replacement.id = '%' + id + '%';
    count_replacement.id = '%' + id + '%';
  }



  let sort_by = "loc.id";
  let sort_type = "asc";


  if (req.query.sort_by) {
    let sortBy = req.query.sort_by;

    if (sortBy == "masking_id") {
      sort_by = "loc.masking_id";
    } else if (sortBy == "ext_location_id") {
      sort_by = "loc.ext_location_id";
    } else if (sortBy == "location_name") {
      sort_by = "loc.location_name";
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
    organizationLocation,
    sequelize
  } = orgConnection(`${org.db_name}`);

  const sql = `SELECT loc.id, loc.ext_location_id,loc.location_name, loc.public_id as loc_public_id, loc.is_primary, loc.address, loc.city, loc.state, loc.zip_code, loc.masking_id,  country.id as country_id, country.name as country_name
  FROM ${db_name}.org_locations as loc 
  INNER JOIN ${process.env.DB_DATABASE}.organizations as org ON org.id = loc.organization_id
  LEFT JOIN ${process.env.DB_DATABASE}.countries as country ON country.id = loc.country_id
  WHERE loc.organization_id =:org_id and loc.status_id !='3' ${search_query}
  ORDER BY ${sort_by}  ${sort_type}  
  LIMIT :limit OFFSET :offset`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async locLis => {
    /**:-total count-:***/
    const sql = `SELECT  count(loc.id) as total_count
  FROM ${db_name}.org_locations as loc 
  INNER JOIN ${process.env.DB_DATABASE}.organizations as org ON org.id = loc.organization_id
  LEFT JOIN ${process.env.DB_DATABASE}.countries as country ON country.id = loc.country_id
  WHERE loc.organization_id =:org_id and loc.status_id !='3' ${search_query}`;
    await sequelize.query(sql, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async loc_count => {
      res.status(200).send({
        loc: await locLis,
        total_count: loc_count[0].total_count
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
  let org = await getOrgPubKey(req.body.org_public_id);
  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  const Location = orgConnection(`${org.db_name}`).organizationLocation;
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
    case 'import': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ]
    }
    case 'create': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('address').not().isEmpty().withMessage("Please enter address."),
        check('city').not().isEmpty().withMessage("Please enter city."),
        check('state').not().isEmpty().withMessage("Please enter state."),
        check('zip_code').not().isEmpty().withMessage("Please enter zip code."),
        check('status_id').not().isEmpty().withMessage("Please provide location status.")
      ]
    }
    case 'update': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('loc_public_id').not().isEmpty().withMessage("Please provide location public id."),
        check('address').not().isEmpty().withMessage("Please enter address."),
        check('city').not().isEmpty().withMessage("Please enter city."),
        check('state').not().isEmpty().withMessage("Please enter state."),
        check('zip_code').not().isEmpty().withMessage("Please enter zip code."),
        check('status_id').not().isEmpty().withMessage("Please provide location status.")
      ]
    }
    case 'view': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('loc_public_id').not().isEmpty().withMessage("Please provide location public id.")
      ]
    }
    case 'delete': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('loc_public_id').not().isEmpty().withMessage("Please provide location public id.")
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