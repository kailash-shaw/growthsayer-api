const orgConnection = require("../../models/org_models");
const date = require('date-and-time');
const db = require("../../models");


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


const Op = db.Sequelize.Op;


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


  let sort_by = "log.id";
  let sort_type = "desc";


  if (req.query.sort_by) {
    let sortBy = req.query.sort_by;

    if (sortBy == "page_name") {
      sort_by = " pages.page_name";
    } else if (sortBy == "event") {
      sort_by = "log.event";
    } else if (sortBy == "user") {
      sort_by = "users.first_name";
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

  // log list
  const sql = `SELECT  log.*, pages.page_name,users.first_name,users.last_name
  FROM  ${db_name}.org_logs as log
  INNER JOIN ${process.env.DB_DATABASE}.pages ON pages.id = log.page_id
  INNER JOIN ${process.env.DB_DATABASE}.users ON users.id = log.user_id
  WHERE pages.status_id='1'   ${search_query}
  ORDER BY ${sort_by} ${sort_type} 
  LIMIT :limit OFFSET :offset`;

  sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async logs => {
    let log_data = await logs;

    if (log_data.length > 0) {
      log_data.map((d, i) => {

        let cur_date = date.format(new Date(d.created_at), 'MM-DD-YYYY HH:MM:SS');
        d.created_at = cur_date;
        return d;
      })

    }

    //log total count
    const sql2 = `SELECT  count(log.id) as total_count
  FROM  ${db_name}.org_logs as log
  INNER JOIN ${process.env.DB_DATABASE}.pages ON pages.id = log.page_id
  INNER JOIN ${process.env.DB_DATABASE}.users ON users.id = log.user_id
  WHERE pages.status_id='1'   ${search_query}`;

    sequelize.query(sql2, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async log_count => {
      res.status(200).send({
        logs: log_data,
        total_count: await log_count[0].total_count
      });
    }).catch(err => {
      res.status(200).send({
        "errors": [{
          "msg": err.message
        }]
      });
    });
  }).catch(err => {
    res.status(200).send({
      "errors": [{
        "msg": err.message
      }]
    });
  });
};


exports.validate = (method) => {
  switch (method) {
    case 'list': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('limit').not().isEmpty().withMessage("limit is required"),
        check('offset').not().isEmpty().withMessage("offset is required")
      ]
    }
  }
}