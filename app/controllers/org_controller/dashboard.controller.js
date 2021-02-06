const date = require('date-and-time');
const orgConnection = require("../../models/org_models");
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
const {
  tdActualAuvSum
} = require('../../helpers/subscription.helper');
const {
  last_week_sales,
  forecast_sales,
  last_week_wos,
  forecast_wos
} = require('../../helpers/dashboard.helper');
const {
  userLog
} = require('../../helpers/logger.helper');

const {
  latestTdActualWeek,
  latestBuActualWeek
} = require("../../helpers/forecast.helper");


const Op = db.Sequelize.Op;

const logger = require("../../helpers/logging");


exports.roiBooster = async (req, res) => {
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

  const {
    sequelize
  } = orgConnection(org.db_name);


  var db_name = `${org.db_name}`;

  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  search_query = `WHERE roi.status =:status`;
  replacement.status = '1';

  var total_week_id_value = await tdActualAuvSum(date, org.db_name);

  const sql = `select sum(if(roi.priority = '9',value,0)) as TotalValueWarning,sum(if(roi.priority = '10',value,0)) as TotalValueCritical,sum(if(roi.priority = '8',value,0)) as TotalValueAction from roi_boosters as roi ${search_query}`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (priority_sum) => {
    /***:- total count -:***/
    const sql = `SELECT count(roi.id) as total_count FROM roi_boosters as roi ${search_query}`;
    await sequelize.query(sql, {
      replacements: replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async booster_count => {
      // sum of total value
      await sequelize.query(`SELECT sum(value) as total_value FROM roi_boosters where status='1'`, {
        type: sequelize.QueryTypes.SELECT
      }).then(async value_sum => {
        let total_roi_booster_sum = value_sum[0].total_value;
        let opt_per = ((1 - (total_roi_booster_sum / total_week_id_value)) * 100).toFixed();

        return res.status(200).send({
          roiPriority: await priority_sum,
          total_count: booster_count[0].total_count,
          total_value: total_roi_booster_sum,
          optimized_percentage: opt_per
        });
      });
    });



  }).catch((err) => {

    let msg = `${process.env.SERVER_VERSION} -  Roi booster list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.sales = async (req, res) => {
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

  let lws = await last_week_sales(org);
  let fs = await forecast_sales(org);
  let ls_wos = await last_week_wos(org);
  let fs_wos = await forecast_wos(org);
  let wos = {
    last_week_wos: 0,
    forecast_wos: 0,
    var: 0,
    var_per: 0
  };
  if (ls_wos.length > 0) {
    var lsWos = ls_wos[0].last_week_wos;
    var fsWos = fs_wos;
    var _var = lsWos - fsWos;
    var var_percentage = ((_var / fsWos) * 100).toFixed();

    wos.last_week_wos = lsWos;
    wos.forecast_wos = fs_wos;
    wos.var = _var;
    wos.var_per = var_percentage;
  }


  let values = [];
  var columns = [{
      key: "lw",
      value: "Last Week"
    },
    {
      key: "forecast",
      value: "Forecast"
    },
    {
      key: "var",
      value: "Var."
    },
    {
      key: "var_percent",
      value: "Var. %"
    }
  ];
  var rows = [{
      key: "sales",
      value: "Sales $"
    },
    {
      key: "unit_sales",
      value: "Unit Sales"
    },
    {
      key: "gm",
      value: "GM %"
    },
    {
      key: "auv",
      value: "AUV"
    },
    {
      key: "wos",
      value: "WOS"
    }
  ];

  const element = lws[0];

  let key = Object.keys(element);

  for (let index = 0; index < key.length; index++) {
    let data = {
      [key[index]]: {
        lw: lws[0][key[index]],
        forecast: fs[0][key[index]],
        var: lws[0][key[index]] - fs[0][key[index]],
        var_percent: (((lws[0][key[index]] - fs[0][key[index]]) / fs[0][key[index]]) * 100).toFixed()
      }
    };
    values.push(data);
  }


  let logMsg = {
    public_key: false,
    user_id: req.user_id,
    page_id: 6,
    event: 'Visit',
    detail: 'Visit Dashboard',
    logger_text: 'One user visited dashboard ',
    errorType: 'success'
  }
  await userLog(logMsg);

  res.status(200).send({
    rows: rows,
    columns: columns,
    values: values,
    wos: wos
  });
};

exports.reorderRecommendation = async (req, res) => {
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

  const {
    sequelize
  } = orgConnection(org.db_name);

  var replacement = {
    org_id: org.id,
  };

  let td_week_id = await latestTdActualWeek(sequelize);


  const sql = `SELECT M.meta_name as cat_name, SUM(receipts) as receipts, sum(B.onhand) as onhand FROM 
  (SELECT P.class_id, SUM(R.raw_receipts) as receipts FROM org_products as P, reorders AS R WHERE 
  P.id = R.item_id AND R.week_of_creation= (SELECT max(week_of_creation) FROM reorders)
  GROUP BY P.class_id ) AS A,
  (SELECT TD.class_id, SUM(TD.on_hand) as onhand FROM td_actuals as TD WHERE week_id='${td_week_id}'
  GROUP BY TD.class_id) as B,
  org_classes C, org_class_details D, org_metas M  
  where C.masking_id LIKE 'CLS0001%' AND C.id = A.class_id AND C.id = B.class_id AND C.id = D.class_id AND D.meta_type='h2'
   AND D.local_meta_id = M.id
    group by cat_name
    ORDER BY receipts DESC LIMIT 5;`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (data) => {
    res.status(200).send({
      products: data.map(item => item.cat_name),
      "ro": data.map(item => (Number(item.receipts) > 0 ? Number(item.receipts) : 0)),
      "uoh": data.map(item => Number(item.onhand))
    });
  }).catch((err) => {

    let msg = `${process.env.SERVER_VERSION} -  Reorder Recommendation error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.fiveWeeksForecast = async (req, res) => {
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

  const {
    sequelize
  } = orgConnection(org.db_name);


  var search_query = '';
  var replacement = {};


  var data = {
    values: [],
    dates: []
  }

  if (req.body.class_id) {
    let class_id = req.body.class_id;
    if (typeof class_id == 'string') {
      search_query = search_query.concat(` and oc.masking_id LIKE :class_id`);
      replacement.class_id = `%${class_id}%`;
    } else {
      search_query = search_query.concat(` and oc.masking_id in(:class_id)`);
      replacement.class_id = class_id;
    }

  }

  const sql = `SELECT sum(auv*unit_sales) as value, week_id FROM td_forecasts as tf join org_classes as oc on tf.class_id=oc.id WHERE week_of_creation=(select max(week_of_creation) from td_forecasts)  ${search_query}  group by week_id limit 5`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (records) => {
    var weekIds = '';
    if (records.length > 0) {
      data.values = records.map(record => record.value);
      weekIds = records.map(record => `'${record.week_id}'`);

      const sql = `select FormatedDate from fiscal_cals where FormatedDate in (select min(FormatedDate) from fiscal_cals where WeekID in (${weekIds}) group by WeekId)`;
      await db.sequelize.query(sql, {
        replacements: replacement,
        type: sequelize.QueryTypes.SELECT
      }).then(async formattedDates => {
        //formate date
        data.dates = formattedDates.map(date => date.FormatedDate.replace(/(\d{4})-(\d{2})-(\d{2})/, '$2/$3'));
      }).catch((err) => {

        let msg = `${process.env.SERVER_VERSION} -  fiscal_cals error  : ${err.message}`;
        logger.error(msg);

        return res.status(200).json({
          errors: [{
            msg: msg
          }]
        });
      });
    }


    return res.status(200).send({
      data: data
    });

  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} -  Sales forecast error  : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: `Sales Forecast error : ${err.message}.`
      }]
    });
  });

};

exports.validate = (method) => {
  switch (method) {
    case 'roi-booster':
    case 'sales':
    case 'reorder-recommendation':
    case 'five-weeks-forecast': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ]
    }
  }
}