const jwt = require("jsonwebtoken");
const date = require('date-and-time');


const db = require("../../models");
const Op = db.Sequelize.Op;

const config = require("../../config/auth.config.js");

const {
  Parser
} = require('json2csv');

const orgConnection = require("../../models/org_models");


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

const logger = require("../../helpers/logging");


const {
  tableActual,
  tableAuto,
  clasIdForH2Productlist,
  clasIdForH3SubTypeProductList,
  countWeek,
  latestWeekID,
  tdOrgClass,
  tdOrganizationLocation,
  tdFiscalCals,
  buFiscalCals,
  buOrgProduct,
  buOrganizationLocation,
  buOrgDistributor,
  productBrand,
  productClass,
  productDistributor,
  latestTdActualWeek,
  latestBuActualWeek,
  fcstGrowthItemId,
  reorderWOS,
  forecastTableGraph

} = require("../../helpers/forecast.helper");

const {
  userLog
} = require('../../helpers/logger.helper');


const {
  trimObj
} = require('../../helpers/crypto.helper');
const {
  tdActualAuvSum
} = require('../../helpers/subscription.helper');

const csv = require('csv');






exports.producImport = async (req, res, next) => {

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

  let header = ["SKUID", "ClassID", "VendorID", "Brand", "ProductName"];

  var classID = [],
    vendorID = [];

  const {
    orgDistributor,
    orgBrand,
    orgProduct,
    orgClass,
    sequelize
  } = orgConnection(org.db_name);

  try {
    const myFile = req.file;
    let csvData = [];
    const csv_data = () => new Promise(async (resolve, reject) => {
      await csv.parse(myFile.buffer.toString('utf-8'), {
        auto_parse: true,
        columns: true,
      }, async (error, data) => {
        if (error) {
          reject(error)
        }

        /***: Checking duplicate column :***/
        if (data.length > 0) {
          let new_header = Object.keys(data[0]);
          new_header.map((d, i) => {
            if (d.trim() != header[i].trim()) {
              res.status(200).json({
                errors: [{
                  msg: `The column name of sample download file should be remain same.`
                }]
              });
              reject(`The column name of sample download file should be remain same.`)
              return;
            }
          });
        }

        let cData = [];
        let product = [];
        let brand = [];
        let csv_index = 2;
        let counter = 0;

        for (let v of data) {
          /***:- Remove space from csv column -:***/
          if (v) {
            v = trimObj(v);
          }


          if (!v.ClassID) {
            let empty = {
              csv_row: csv_index,
              val: v.ClassID

            };
            classID.push(empty);
          }
          if (!v.VendorID) {
            let empty = {
              csv_row: csv_index,
              val: v.VendorID

            };
            vendorID.push(empty);
          }

          if (v.ClassID && v.VendorID) {
            product.push({
              organization_id: org.id,

              masking_id: v.SKUID,
              class_id: v.ClassID,
              distributor_id: v.VendorID,
              brand_id: v.Brand,
              product_name: v.ProductName,
              status_id: '1',
              csv_key: csv_index
            });
          }

          brand.push(v.Brand);
          csv_index++;
          counter++;

          if (counter == data.length) {
            cData.push({
              product: product,
              brand: brand
            });
            resolve(cData);
          }
        }
      });
    });


    await csv_data().then(async (data) => {
      csvData = await data;
      let dataImport = new Promise(async (resolve, reject) => {
        var unique = csvData[0].brand.filter((value, index, self) => {
          return self.indexOf(value) === index;
        });

        Promise.all(unique.map(async (data) => {
            await orgBrand.findOne({
              where: {
                "brand_name": data,
                "status_id": "1"
              }
            }).then(async (result) => {
              if (!result) {
                await orgBrand.create({
                  "brand_name": data,
                  "status_id": "1"
                }).then((result) => {
                  //
                }).catch((err) => {
                  let msg = `${process.env.SERVER_VERSION} -  New brand insert error : ${err.message}`;
                  logger.error(msg);

                  console.log(msg)
                });
              }
            }).catch((err) => {
              let msg = `${process.env.SERVER_VERSION} -  Old brand search error : ${err.message}`;
              logger.error(msg);

              console.log(msg)
            });

          })

        ).then(() => {
          return resolve(1);
        });

      });

      await dataImport.then(async (val) => {
        let new_entry = [];
        let duplicate_masking_id = [];


        for (let index = 0; index < csvData[0].product.length; index++) {
          const csv = csvData[0].product[index];

          /***:- Find distributor id -:****/
          let distributor_id = await productDistributor(orgDistributor, csv.distributor_id)


          if (!distributor_id) {
            let empty = {
              csv_row: csv.csv_key,
              val: csv.distributor_id

            }
            vendorID.push(empty)
          }


          /***:- Find class id -:****/
          let class_id = await productClass(orgClass, csv.class_id)

          /* if (class_id) {
             csv.class_id = class_id;
           }*/
          if (!class_id) {
            let empty = {
              csv_row: csv.csv_key,
              val: csv.class_id

            }
            classID.push(empty)
          }

          /***:- Find brand id -:****/
          let brand_id = await productBrand(orgBrand, csv.brand_id);
          console.log('brand_idbrand_idbrand_id', brand_id);
          csv.brand_id = brand_id;

          /***:- Insert new product -:****/
          if (distributor_id && class_id) {
            csv.distributor_id = distributor_id;
            csv.class_id = class_id;

            await orgProduct.findOne({
              where: {
                "masking_id": csv.masking_id,
                "status_id": "1"
              }
            }).then(async (result) => {
              if (!result) {
                await orgProduct.create(csv).then((result) => {
                  if (result) {
                    console.log('new inserted product id : ' + result.id)
                  }
                }).catch((err) => {
                  let msg = `${process.env.SERVER_VERSION} -  new product insertion error : ${err.message}`;
                  logger.error(msg);

                  console.log(msg);
                });

                new_entry.push(csv);
              } else {
                duplicate_masking_id.push(csv);
              }
            });
          }
        }

        let logMsg = {
          public_key: false,
          user_id: req.user_id,
          page_id: 21,
          event: 'Visit',
          detail: 'product Import',
          logger_text: 'One user imported product',
          errorType: 'success'
        }
        await userLog(logMsg);

        res.status(200).send({
          "success": [{
            msg: "You've imported the Product data successfully.",
            notInsertedData: {
              ClassID: classID,
              VendorID: vendorID
            }
          }]
        });
      });

    });


  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} -  product import error : ${JSON.stringify(error)}`;
    logger.error(msg);
    next(error)
  }
}

exports.productList = async (req, res) => {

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

  if (req.query.product_name) {
    let product_name = req.query.product_name;
    search_query = `AND prd.product_name LIKE :product_name`;
    replacement.product_name = '%' + product_name + '%';
    count_replacement.product_name = '%' + product_name + '%';
  }

  let sort_by = "prd.id";
  let sort_type = "asc";


  if (req.query.sort_by) {
    let sortBy = req.query.sort_by;

    if (sortBy == "masking_id") {
      sort_by = "prd.masking_id";
    } else if (sortBy == "class_msk_id") {
      sort_by = "cls.masking_id";
    } else if (sortBy == "distributor_msk_id") {
      sort_by = "dis.masking_id";
    } else if (sortBy == "brand_name") {
      sort_by = "brnd.brand_name";
    } else if (sortBy == "product_name") {
      sort_by = "prd.product_name";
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
    sequelize
  } = orgConnection(`${org.db_name}`);

  const sql = `SELECT prd.*,dis.masking_id as distributor_msk_id, brnd.brand_name, cls.masking_id as class_msk_id

  FROM org_products as prd 

  INNER JOIN org_distributors as dis ON prd.distributor_id = dis.id
  INNER JOIN org_brands as brnd ON prd.brand_id = brnd.id
  INNER JOIN org_classes as cls ON prd.class_id = cls.id

  WHERE prd.status_id !='3' ${search_query}
  ORDER BY ${sort_by} ${sort_type}
  LIMIT :limit OFFSET :offset`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async prdList => {
    /**:-total count-:***/
    const sql = `SELECT count(prd.id) as total_count
        FROM org_products as prd 

        INNER JOIN org_distributors as dis ON prd.distributor_id = dis.id
        INNER JOIN org_brands as brnd ON prd.brand_id = brnd.id
        INNER JOIN org_classes as cls ON prd.class_id = cls.id

        WHERE prd.status_id !='3' ${search_query}`;

    await sequelize.query(sql, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async prd_count => {
      res.status(200).send({
        productList: await prdList,
        total_count: prd_count[0].total_count
      });
    }).catch(err => {
      let msg = `${process.env.SERVER_VERSION} -  org product count  error : ${err.message}`;
      logger.error(msg);

      res.status(200).send({
        "errors": [{
          "msg": msg
        }]
      });
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  org product list  error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};



exports.buActualImport = async (req, res, next) => {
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

  const created_at = date.format(new Date(), 'YYYY-MM-DD HH:mm:ss');

  var import_type = req.body.import_type;
  var update_confirmed = req.body.update_confirmed;
  var week_id = req.body.week_id;

  if (week_id) {
    week_id = week_id.trim();
  }
  var onboarding = req.body.onboarding;

  var file = req.file;
  let mimetype = ['text/plain',
    'text/x-csv',
    'application/vnd.ms-excel',
    'application/csv',
    'application/x-csv',
    'text/csv',
    'text/comma-separated-values',
    'text/x-comma-separated-values',
    'text/tab-separated-values',
    'application/octet-stream'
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

  const {
    buActual,
    organizationLocation,
    orgDistributor,
    orgProduct,
    sequelize
  } = orgConnection(org.db_name);

  let header = ['ItemID', 'LocationID', 'WeekID', 'OnHand', 'TargetOh', 'Receipts', 'Demand', 'UnitSales', 'Adj', 'Prod', 'AUV', 'AUC', 'VendorID'];

  var itemID = [],
    locationID = [],
    weekID = [],
    vendorID = [];
  try {
    const myFile = req.file;
    let csvData = [];
    const csv_data = () => new Promise(async (resolve, reject) => {
      await csv.parse(myFile.buffer.toString('utf-8'), {
        auto_parse: true,
        columns: true,
      }, async (error, data) => {
        if (error) {
          reject(error)
        }
        if (data.length > 0) {
          let new_header = Object.keys(data[0]);

          new_header.map((d, i) => {
            if (d.trim() != header[i].trim()) {
              res.status(200).json({
                errors: [{
                  msg: 'The column  name of sample download file should be remain same.'
                }]
              });
              reject(`The column name of sample download file should be remain same.`)
              return;
            }
          });
        }

        if (onboarding != '1') {
          /****:- Checking week id existance  -:*****/
          if (import_type != 3 && update_confirmed == 0) {
            let sql = `SELECT count(week_id) as week_id_count FROM bu_actuals where week_id=:week_id`;
            await sequelize.query(sql, {
              replacements: {
                week_id: week_id
              },
              type: sequelize.QueryTypes.SELECT
            }).then(async week_count => {
              if (week_count[0].week_id_count > 0) {
                res.status(200).json({
                  errors: [{
                    msg: `This week id already exist. Do you want to update?`
                  }]
                });
                return reject(`This week id already exist. Do you want to update?`);
              }
            }).catch(err => {
              let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;
              logger.error(msg);

              res.status(200).send({
                "errors": [{
                  "msg": msg
                }]
              });

              return reject(err.message);
            });
          }
        }


        let cData = [];
        let csv_index = 2;
        let counter = 0;

        for (let v of data) {
          /***:- Remove space from csv column -:***/
          if (v) {
            v = trimObj(v);
          }


          if (!v.ItemID) {
            let empty = {
              csv_row: csv_index,
              val: v.ItemID

            }
            itemID.push(empty)
          }
          if (!v.LocationID) {
            let empty = {
              csv_row: csv_index,
              val: v.LocationID

            }
            locationID.push(empty)
          }
          if (!v.WeekID) {
            let empty = {
              csv_row: csv_index,
              val: v.WeekID

            }
            weekID.push(empty)
          }
          if (!v.VendorID) {
            let empty = {
              csv_row: csv_index,
              val: v.VendorID

            }
            vendorID.push(empty)
          }

          if (v.ItemID && v.LocationID && v.WeekID && v.VendorID) {
            cData.push({
              organization_id: org.id,
              week_id: '',
              quarter: '',
              item_id: v.ItemID,
              location_id: v.LocationID,
              WeekID: v.WeekID,
              on_hand: v.OnHand,
              target_oh: v.TargetOh,
              receipts: v.Receipts,
              demand: v.Demand,
              unit_sales: v.UnitSales,
              adjustment: v.Adj,
              production: v.Prod,
              auv: v.AUV,
              auc: v.AUC,
              distributor_id: v.VendorID,
              csv_key: csv_index
            });
          }

          csv_index++;
          counter++;
          if (counter == data.length) {
            resolve(cData);
          }

        }
      })
    });
    await csv_data().then(async (data) => {
      let csvData = await data;

      if (onboarding != '1') {
        /***:- filter only requested week if -:***/
        csvData.filter((d, i) => {
          if (d.WeekID == week_id) {
            return d;
          }
        });

        if (csvData.length == 0) {
          res.status(200).send({
            "errors": [{
              "msg": `No new data found.`
            }]
          });
          return;
        }
      }


      let
        dataImport = new Promise(async (resolve, reject) => {
          var counter = 1;
          for (let index = 0; index < csvData.length; index++) {
            const csv = csvData[index];
            if (!csv.on_hand) {
              csv.on_hand = 0;
            } else if (isNaN(csv.on_hand)) {
              csv.on_hand = 0;
            }


            if (!csv.target_oh) {
              csv.target_oh = 0;
            } else if (isNaN(csv.target_oh)) {
              csv.target_oh = 0;
            }

            if (!csv.receipts) {
              csv.receipts = 0;
            } else if (isNaN(csv.receipts)) {
              csv.receipts = 0;
            }

            if (!csv.demand) {
              csv.demand = 0;
            } else if (isNaN(csv.demand)) {
              csv.demand = 0;
            }

            if (!csv.unit_sales) {
              csv.unit_sales = 0;
            } else if (isNaN(csv.unit_sales)) {
              csv.unit_sales = 0;
            }

            if (!csv.adjustment) {
              csv.adjustment = 0;
            } else if (isNaN(csv.adjustment)) {
              csv.adjustment = 0;
            }

            if (!csv.production) {
              csv.production = 0;
            } else if (isNaN(csv.production)) {
              csv.production = 0;
            }

            if (!csv.auv) {
              csv.auv = 0;
            } else if (isNaN(csv.auv)) {
              csv.auv = 0;
            }
            if (!csv.auc) {
              csv.auc = 0;
            } else if (isNaN(csv.auc)) {
              csv.auc = 0;
            }


            /***:- Find fiscal_cals id -:****/
            let fiscal = await buFiscalCals(csv.WeekID);
            if (fiscal.length == 0) {
              let empty = {
                csv_row: csv.csv_key,
                val: csv.WeekID

              }
              weekID.push(empty)
            }

            /***:- Find product id -:****/
            let item_id = await buOrgProduct(orgProduct, csv.item_id);
            if (!item_id) {
              let empty = {
                csv_row: csv.csv_key,
                val: csv.item_id

              }
              itemID.push(empty)
            }

            /***:- Find distributor id -:****/
            let distributor_id = await buOrgDistributor(orgDistributor, csv.distributor_id);
            if (!distributor_id) {
              let empty = {
                csv_row: csv.csv_key,
                val: csv.distributor_id

              }
              vendorID.push(empty)
            }


            /***:- Find location id -:****/
            let location_id = await buOrganizationLocation(organizationLocation, csv.location_id)
            if (!location_id) {
              let empty = {
                csv_row: csv.csv_key,
                val: csv.location_id

              }
              locationID.push(empty)
            }



            if (fiscal.length > 0 && item_id && distributor_id && location_id) {
              csv.week_id = fiscal[0].WeekID;
              csv.quarter = fiscal[0].Quarter;
              csv.year = fiscal[0].Year;

              csv.item_id = item_id;
              csv.distributor_id = distributor_id;
              csv.location_id = location_id;
              csv.created_at = created_at;
              await buActual.findOne({
                where: {
                  "item_id": csv.item_id,
                  "week_id": csv.week_id,
                  "location_id": csv.location_id
                }
              }).then(async (result) => {
                if (!result) {
                  await buActual.create(csv).then((result) => {
                    if (result) {
                      console.log('new inserted BU id : ' + result.id);
                    }
                    if (counter == csvData.length) {
                      return resolve(1);
                    }
                    counter++;
                  }).catch((err) => {
                    let msg = `${process.env.SERVER_VERSION} -  new  BU error : ${err.message}`;
                    logger.error(msg);

                    console.log(msg);
                  });
                } else {
                  buActual.update(csv, {
                    where: {
                      "item_id": csv.item_id,
                      "week_id": csv.week_id,
                      "location_id": csv.location_id
                    }
                  }).then(user => {
                    console.log('updated BU id : ' + result.id);
                    if (counter == csvData.length) {
                      return resolve(1);
                    }
                    counter++;
                  }).catch(err => {
                    let msg = `${process.env.SERVER_VERSION} -  error : ${err.message}`;
                    logger.error(msg);

                    res.status(200).send({
                      "errors": [{
                        "msg": msg
                      }]
                    });
                  });
                }
              });
            } else {
              if (counter == csvData.length) {
                return resolve(1);
              }
              counter++;
            }
          }
        });

      await dataImport.then(async (val) => {
        let dd = await val;
        var sql = '';
        if (onboarding != '1') {
          sql = `SELECT location_id, MAX(week_id) as week_id from bu_actuals  where created_at='${created_at}' and week_id='${week_id}' GROUP BY location_id`;
        } else {
          sql = `SELECT location_id, MAX(week_id) as week_id from bu_actuals  where created_at='${created_at}' GROUP BY location_id`;
        }



        console.log(sql)
        await sequelize.query(sql, {
          type: db.sequelize.QueryTypes.SELECT
        }).then(async uniq_loc => {

          let forecast_queu = await uniq_loc;
          if (forecast_queu.length > 0) {
            for (let index = 0; index < forecast_queu.length; index++) {
              const element = forecast_queu[index];
              console.log('element', element)
              await db.ForecastQueue.findOne({
                where: {
                  "organization_id": org.id,
                  "week_id": forecast_queu[index].week_id,
                  "location_id": forecast_queu[index].location_id,
                },
                order: [
                  ['id', 'DESC']
                ]
              }).then(async (result) => {
                var ts = {
                  "organization_id": org.id,
                  "week_id": forecast_queu[index].week_id,
                  "location_id": forecast_queu[index].location_id,
                  "bu_forecast_start": '1'

                };

                if (result) {
                  if (result.is_job_completed == '1') {
                    await db.ForecastQueue.create(ts).then(async (result) => {
                      console.log('new task created');
                    });
                  } else {
                    if (result.td_forecast_start == '1') {
                      ts.job_start = '1';
                    }
                    await db.ForecastQueue.update(ts, {
                      where: {
                        "organization_id": org.id,
                        "week_id": forecast_queu[index].week_id,
                        "location_id": forecast_queu[index].location_id,
                        "id": result.id
                      }
                    }).then(async (result) => {
                      console.log('task updated');
                    });
                  }

                } else {
                  await db.ForecastQueue.create(ts).then(async (result) => {
                    console.log('new task inserted');
                  });
                }
              });

            }
          }

        }).catch(err => {
          let msg = `${process.env.SERVER_VERSION} -  td actuals location find error : ${err.message}`;
          logger.error(msg);

          res.status(200).send({
            "errors": [{
              "msg": msg
            }]
          });
        });

        res.status(200).send({
          "success": [{
            msg: "You've imported the BU data successfully.",
            notInsertedData: {
              ItemID: itemID,
              LocationID: locationID,
              WeekID: weekID,
              VendorID: vendorID
            }

          }]
        });
      });

    });
  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} -  td actuals location find error : ${JSON.stringify(error)}`;
    logger.error(msg);

    next(msg)
  }
}

exports.buList = async (req, res) => {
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
    buActual
  } = orgConnection(org.db_name);
  /***:- list bu actuals-:****/
  await buActual.findAll({
    where: {
      organization_id: org.id
    }
  }).then(async (result) => {
    if (result) {
      res.status(200).send({
        buList: await result
      });
    }
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} -  bu actual list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.buForecastList = async (req, res) => {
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
    buForecast,
    sequelize
  } = orgConnection(org.db_name);


  var db_name = `${org.db_name}`;

  let limit = req.query.limit,
    offset = req.query.offset;

  var search_query = '';

  var replacement = {
    offset: parseInt(offset),
    limit: parseInt(limit),
    org_id: org.id,
  };
  var count_replacement = {
    org_id: org.id,
  };

  if (req.query.product_id) {
    let product_id = req.query.product_id;
    search_query = `WHERE p.masking_id LIKE :product_id`;
    replacement.product_id = '%' + product_id + '%';
    count_replacement.product_id = '%' + product_id + '%';
  }

  if (req.query.location_id) {
    let location_id = req.query.location_id;
    search_query = search_query.concat(` AND l.masking_id LIKE :location_id`);
    replacement.location_id = '%' + location_id + '%';
    count_replacement.location_id = '%' + location_id + '%';
  }

  if (req.query.distributor_id) {
    let distributor_id = req.query.distributor_id;
    search_query = search_query.concat(` AND d.masking_id LIKE :distributor_id`);
    replacement.distributor_id = '%' + distributor_id + '%';
    count_replacement.distributor_id = '%' + distributor_id + '%';
  }
  if (req.query.class_id) {
    let class_id = req.query.class_id;
    search_query = search_query.concat(` AND p.class_id =:class_id`);
    replacement.class_id = class_id;
    count_replacement.class_id = class_id;
  }


  if (req.query.week_of_creation) {
    let week_of_creation = req.query.week_of_creation;
    search_query = search_query.concat(` AND buc.week_of_creation =:week_of_creation`);
    replacement.week_of_creation = week_of_creation;
    count_replacement.week_of_creation = week_of_creation;
  }


  const sql = `SELECT p.masking_id as product_masking_id, l.masking_id as loc_masking_id,d.masking_id as distributor_masking_id, d.distributor_name, buc.* FROM bu_forecasts as buc 
  JOIN org_products as p ON p.id = buc.item_id 
  JOIN org_locations as l ON l.id = buc.location_id 
  JOIN org_distributors as d ON d.id = buc.distributor_id

  ${search_query}
  ORDER BY p.masking_id
  LIMIT :limit OFFSET :offset`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    /***:- total count -:***/
    const sql = `SELECT count(buc.id) as total_count  FROM bu_forecasts as buc JOIN org_products as p ON p.id = buc.item_id JOIN org_locations as l ON l.id = buc.location_id JOIN org_distributors as d ON d.id = buc.distributor_id ${search_query}`;
    await sequelize.query(sql, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async loc_count => {
      res.status(200).send({
        buForecastList: await result,
        total_count: loc_count[0].total_count
      });
    })
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} -  bu forecast list error : ${err.message}`;
    logger.error(msg);


    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.buForecastDownload = async (req, res) => {

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  /***:- checking authentication -:***/
  let token = req.query.token;
  jwt.verify(token, config.secret, (err, decoded) => {
    if (err) {
      res.status(401).send({
        errors: [{
          msg: "You're not authorized."
        }]
      });
    }
  });

  let org = await getOrgPubKey(req.query.org_public_id);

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

  /***:- list bu actuals-:****/
  const sql = `SELECT p.masking_id as ProductID, l.masking_id as LocationID,d.masking_id as DistributorID, buc.week_id as WeekID,buc.on_hand as OnHand,buc.target_oh as TargetOH,buc.receipts as Receipts,buc.demand as Demand,buc.unit_sales as UnitSales,buc.adjustment as Adjustment,buc.production as Production,buc.auv as AUV,buc.auc as AUC FROM bu_forecasts as buc JOIN org_products as p ON p.id = buc.item_id JOIN org_locations as l ON l.id = buc.location_id JOIN org_distributors as d ON d.id = buc.distributor_id
  ORDER BY p.masking_id`;
  await sequelize.query(sql, {
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {

    if (result.length > 0) {
      let fields = Object.keys(result[0]);
      /*fields = fields.map((d, i) => {
        d = d.replace("_", " ");
        d = ucFirstAllWords(d);
        return d;
      });*/
      let fileName = `bu-forecast-${org.name}-date.csv`;
      let data = result;
      const json2csv = new Parser({
        fields
      });
      const csv = json2csv.parse(data);
      res.header('Content-Type', 'text/csv');
      res.attachment(fileName);
      return res.send(csv);
    } else {
      res.status(200).json({
        success: [{
          msg: `Data not found.`
        }]
      });
    }
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - bu forecast download error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.buForecastLineChart = async (req, res) => {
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
    buForecast,
    sequelize
  } = orgConnection(org.db_name);


  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  if (req.query.item_id) {
    let item_id = req.query.item_id;
    search_query = `WHERE buc.item_id =:item_id`;
    replacement.item_id = item_id;
  }

  const sql = `SELECT buc.week_id,buc.demand FROM bu_forecasts as buc JOIN org_products as p ON p.id = buc.item_id JOIN org_locations as l ON l.id = buc.location_id JOIN org_distributors as d ON d.id = buc.distributor_id ${ search_query} ORDER BY buc.week_id`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    let week_id = [];
    let demand = [];
    if (result) {
      result.map((data, index) => {
        week_id.push(data.week_id);
        demand.push(data.demand);

      });
    }
    res.status(200).send({
      buForecastLineChart: {
        week_id: week_id,
        demand: demand
      }
    });

  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - bu forecast download error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: `bu actual list error : ${err.message}.`
      }]
    });
  });

};

exports.tdActualImport = async (req, res, next) => {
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

  var emptyData = [];
  var classID = [];
  var weekID = [];
  var locationID = [];

  const created_at = date.format(new Date(), 'YYYY-MM-DD HH:mm:ss');

  var import_type = req.body.import_type;
  var update_confirmed = req.body.update_confirmed;
  var week_id = req.body.week_id;
  var onboarding = req.body.onboarding;

  /***:- Checking file type -:***/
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

  let header = ['ClassID', 'LocationID', 'WeekID', 'OnHand', 'TargetOh', 'Receipts', 'Demand', 'UnitSales', 'Adj', 'Prod', 'AUV', 'AUC'];

  const {
    tdActual,
    organizationLocation,
    orgClass,
    sequelize,
    Sequelize
  } = orgConnection(org.db_name);

  try {
    const myFile = req.file;
    let csvData = [];

    const csv_data = () => new Promise(async (resolve, reject) => {
      await csv.parse(myFile.buffer.toString('utf-8'), {
        auto_parse: true,
        columns: true,
      }, async (error, data) => {
        if (error) {
          reject(error)
        }

        /***: Checking duplicate column :***/
        if (data.length > 0) {
          let new_header = Object.keys(data[0]);
          new_header.map((d, i) => {
            if (d.trim() != header[i].trim()) {
              res.status(200).json({
                errors: [{
                  msg: `The column name of sample download file should be remain same.`
                }]
              });
              reject(`The column name of sample download file should be remain same.`)
              return;
            }
          });
        }


        if (onboarding != '1') {
          /****:- Checking week id existance  -:*****/
          if (import_type != 3 && update_confirmed == 0) {
            let sql = `SELECT count(week_id) as week_id_count FROM td_actuals where week_id=:week_id`;
            await sequelize.query(sql, {
              replacements: {
                week_id: week_id
              },
              type: sequelize.QueryTypes.SELECT
            }).then(async week_count => {
              if (week_count[0].week_id_count > 0) {
                res.status(200).json({
                  errors: [{
                    msg: `This week id already exist. Do you want to update?`
                  }]
                });
                //if (error) {
                return reject(`This week id already exist. Do you want to update?`);
              }
            }).catch(err => {
              let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;
              logger.error(msg);

              res.status(200).send({
                "errors": [{
                  "msg": msg
                }]
              });

              return reject(err.message);
            });
          }

        }

        let cData = [];
        let csv_index = 2;
        let counter = 0;


        for (let v of data) {
          /***:- Remove space from csv column -:***/
          if (v) {
            v = trimObj(v);
          }

          if (!v.ClassID) {
            let empty = {
              csv_row: csv_index,
              val: v.ClassID

            }
            classID.push(empty)
          }
          if (!v.WeekID) {
            let empty = {
              csv_row: csv_index,
              val: v.WeekID

            }
            weekID.push(empty)
          }
          if (!v.LocationID) {
            let empty = {
              csv_row: csv_index,
              val: v.LocationID

            }
            locationID.push(empty)
          }

          if (v.ClassID && v.WeekID && v.LocationID) {
            cData.push({
              organization_id: org.id,
              week_id: null,
              year: null,
              quarter: null,
              class_id: v.ClassID,
              location_id: v.LocationID,
              WeekID: v.WeekID,
              on_hand: v.OnHand,
              target_oh: v.TargetOh,
              receipts: v.Receipts,
              demand: v.Demand,
              unit_sales: v.UnitSales,
              adjustment: v.Adj,
              production: v.Prod,
              auv: v.AUV,
              auc: v.AUC,
              csv_key: csv_index
            });
          }

          csv_index++;
          counter++;
          if (counter == data.length) {
            resolve(cData);
          }
        }
      })
    });


    await csv_data().then(async (data) => {
      let csvData = await data;

      if (onboarding != '1') {
        /***:- filter only requested week if -:***/
        csvData = csvData.filter((d, i) => {
          if (d.WeekID == week_id) {
            return d;
          }
        });

        if (csvData.length == 0) {
          res.status(200).send({
            "errors": [{
              "msg": `No new data found.`
            }]
          });
          return;
        }
      }

      let dataImport = new Promise(async (resolve, reject) => {

        let count = 1;
        for (let index = 0; index < csvData.length; index++) {
          const element = csvData[index];

          if (!csvData[index].on_hand) {
            csvData[index].on_hand = 0;
          } else if (isNaN(csvData[index].on_hand)) {
            csvData[index].on_hand = 0;
          }
          if (!csvData[index].target_oh) {
            csvData[index].target_oh = 0;
          } else if (isNaN(csvData[index].target_oh)) {
            csvData[index].target_oh = 0;
          }

          if (!csvData[index].receipts) {
            csvData[index].receipts = 0;
          } else if (isNaN(csvData[index].receipts)) {
            csvData[index].receipts = 0;
          }

          if (!csvData[index].adjustment) {
            csvData[index].adjustment = 0;
          } else if (isNaN(csvData[index].adjustment)) {
            csvData[index].adjustment = 0;
          }

          if (!csvData[index].production) {
            csvData[index].production = 0;
          } else if (isNaN(csvData[index].production)) {
            csvData[index].production = 0;
          }


          if (!csvData[index].demand) {
            csvData[index].demand = 0;
          } else if (isNaN(csvData[index].demand)) {
            csvData[index].demand = 0;
          }


          if (!csvData[index].unit_sales) {
            csvData[index].unit_sales = 0;
          } else if (isNaN(csvData[index].unit_sales)) {
            csvData[index].unit_sales = 0;
          }

          if (!csvData[index].auv) {
            csvData[index].auv = 0;
          } else if (isNaN(csvData[index].auv)) {
            csvData[index].auv = 0;
          }

          if (!csvData[index].auc) {
            csvData[index].auc = 0;
          } else if (isNaN(csvData[index].auc)) {
            csvData[index].auc = 0;
          }

          //***:- Find class id -:****/
          let class_id = await tdOrgClass(orgClass, csvData[index].class_id);
          if (!class_id) {
            let empty = {
              csv_row: element.csv_key,
              val: element.class_id

            }
            classID.push(empty)
          }

          /***:- Find location id -:****/
          let location_id = await tdOrganizationLocation(organizationLocation, csvData[index].location_id);
          if (!location_id) {
            let empty = {
              csv_row: element.csv_key,
              val: element.location_id

            }
            locationID.push(empty)
          }


          /***:- Find fiscal_cals id -:****/
          let week_id = await tdFiscalCals(csvData[index].WeekID);
          if (week_id.length == 0) {
            let empty = {
              csv_row: element.csv_key,
              val: element.WeekID

            }
            weekID.push(empty)
          }


          if (class_id && location_id && week_id.length > 0) {
            csvData[index].class_id = class_id;
            csvData[index].location_id = location_id;

            csvData[index].week_id = week_id[0].WeekID;
            csvData[index].quarter = week_id[0].Quarter;
            csvData[index].year = week_id[0].Year;

            csvData[index].created_at = created_at;

            /***:- Insert new product -:****/
            await tdActual.findOne({
              where: {
                "class_id": csvData[index].class_id,
                "week_id": csvData[index].week_id,
                "location_id": csvData[index].location_id
              }
            }).then(async (result) => {
              if (!result) {
                await tdActual.create(csvData[index]).then((result) => {
                  if (result) {
                    console.log('new inserted TD id : ' + result.id);
                  }

                  if (count == csvData.length) {
                    return resolve(1);
                  }
                  count++;
                }).catch((err) => {
                  let msg = `${process.env.SERVER_VERSION} -new  TD insert error : ${err.message}`;
                  logger.error(msg);

                  console.log(msg);
                });
              } else {
                tdActual.update(csvData[index], {
                  where: {
                    "class_id": csvData[index].class_id,
                    "week_id": csvData[index].week_id,
                    "location_id": csvData[index].location_id
                  }
                }).then(async updatedTDActual => {
                  let updated_TD_Actual = await updatedTDActual

                  if (count == csvData.length) {
                    return resolve(1);
                  }
                  count++;

                  console.log('updated TD id : ' + result.id, csvData[index]);
                }).catch(err => {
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

          } else {
            if (count == csvData.length) {
              return resolve(1);
            }
            count++;
          }

        }

      });


      await dataImport.then(async (val) => {

        let dd = await val;

        if (dd) {
          var sql3 = '';
          if (onboarding != '1') {
            sql3 = `SELECT location_id, MAX(week_id) as week_id from td_actuals  where created_at='${created_at}' and week_id='${week_id}' GROUP BY location_id`;
          } else {
            sql3 = `SELECT location_id, MAX(week_id) as week_id from td_actuals  where created_at='${created_at}' GROUP BY location_id`;
          }

          await sequelize.query(sql3, {
            type: db.sequelize.QueryTypes.SELECT
          }).then(async uniq_loc => {
            let forecast_queu = await uniq_loc;

            if (forecast_queu.length > 0) {
              for (let index = 0; index < forecast_queu.length; index++) {
                const element = forecast_queu[index];

                await db.ForecastQueue.findOne({
                  where: {
                    "organization_id": org.id,
                    "week_id": forecast_queu[index].week_id,
                    "location_id": forecast_queu[index].location_id,
                  },
                  order: [
                    ['id', 'DESC']
                  ]
                }).then(async (result) => {
                  var ts = {
                    "organization_id": org.id,
                    "week_id": forecast_queu[index].week_id,
                    "location_id": forecast_queu[index].location_id,
                    "td_forecast_start": '1'

                  };

                  if (result) {
                    if (result.is_job_completed == '1') {
                      await db.ForecastQueue.create(ts).then(async (result) => {
                        console.log('new task created');
                      });
                    } else {
                      if (result.bu_forecast_start == '1') {
                        ts.job_start = '1';
                      }
                      await db.ForecastQueue.update(ts, {
                        where: {
                          "organization_id": org.id,
                          "week_id": forecast_queu[index].week_id,
                          "location_id": forecast_queu[index].location_id,
                          "id": result.id
                        }
                      }).then(async (result) => {
                        console.log('task updated');
                      });
                    }

                  } else {
                    await db.ForecastQueue.create(ts).then(async (result) => {
                      console.log('new task inserted');
                    });
                  }
                });

              }
            }

          }).catch(err => {
            let msg = `${process.env.SERVER_VERSION} - td actuals week_id find error  : ${err.message}`;
            logger.error(msg);

            res.status(200).send({
              "errors": [{
                "msg": msg
              }]
            });
          });
        }

      });
      res.status(200).send({
        "success": [{
          msg: "You've imported the TD data successfully.",
          notInsertedData: {
            ClassID: classID,
            LocationID: locationID,
            WeekID: weekID
          }
        }]
      });
    });


  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} -   error : ${JSON.stringify(error)}`;
    logger.error(msg);

    next(msg)
  }
}

exports.tdActualList = async (req, res) => {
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
    tdActual
  } = orgConnection(org.db_name);
  /***:- list bu actuals-:****/
  await tdActual.findAll({
    where: {
      organization_id: org.id
    }
  }).then(async (result) => {
    if (result) {
      res.status(200).send({
        tdList: await result
      });
    }
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - bu actual list error  : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.tdForecastList = async (req, res) => {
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
    tdForecast,
    sequelize
  } = orgConnection(org.db_name);


  var db_name = `${org.db_name}`;

  let limit = req.query.limit,
    offset = req.query.offset;

  var search_query = '';

  var replacement = {
    offset: parseInt(offset),
    limit: parseInt(limit),
    org_id: org.id,
  };
  var count_replacement = {
    org_id: org.id,
  };

  if (req.query.class_id) {
    let class_id = req.query.class_id;

    search_query = `WHERE class_id =:class_id`;
    replacement.class_id = class_id;
    count_replacement.class_id = class_id;
  }
  if (req.query.location_id) {
    let location_id = req.query.location_id;
    search_query = search_query.concat(` AND l.masking_id LIKE :location_id`);
    replacement.location_id = '%' + location_id + '%';
    count_replacement.location_id = '%' + location_id + '%';
  }
  if (req.query.week_id) {
    let week_id = req.query.week_id;
    search_query = search_query.concat(` AND week_id LIKE :week_id`);
    replacement.week_id = '%' + week_id + '%';
    count_replacement.week_id = '%' + week_id + '%';
  }

  if (req.query.week_of_creation) {
    let week_of_creation = req.query.week_of_creation;
    search_query = search_query.concat(` AND td.week_of_creation =:week_of_creation`);
    replacement.week_of_creation = week_of_creation;
    count_replacement.week_of_creation = week_of_creation;
  }


  const sql = `SELECT c.masking_id as masking_id, l.masking_id as location, class_id, week_id, on_hand, target_oh, receipts, planned_receipts,demand, unit_sales, adjustment, production, auv, auc,week_of_creation FROM td_forecasts as td join org_classes as c on c.id=td.class_id join org_locations as l on l.id=td.location_id  
  ${search_query}
  ORDER BY c.masking_id, week_id
  LIMIT :limit OFFSET :offset`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    /***:- total count -:***/
    const sql = `SELECT count(td.id) as total_count FROM td_forecasts as td join org_classes as c on c.id=td.class_id join org_locations as l on l.id=td.location_id  
  ${search_query}`;
    await sequelize.query(sql, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async count => {
      res.status(200).send({
        tdForecastList: await result,
        total_count: count[0].total_count
      });
    })
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - TD actual list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.tdForecastDownload = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  /***:- checking authentication -:***/
  let token = req.query.token;
  jwt.verify(token, config.secret, (err, decoded) => {
    if (err) {
      res.status(401).send({
        errors: [{
          msg: "You're not authorized."
        }]
      });
    }
  });

  let org = await getOrgPubKey(req.query.org_public_id);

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
  var replacement = {
    org_id: org.id,
  };


  const sql = `SELECT c.masking_id as ClassID, l.masking_id as LocationID, td.week_id as WeekID, td.on_hand as OnHand, td.target_oh as TargetOH, td.receipts as Receipts, td.demand as Demand, td.unit_sales as UnitSales, td.adjustment as Adjustment, td.production as Production, td.auv as AUV, td.auc as AUC FROM td_forecasts as td join org_classes as c on c.id=td.class_id join org_locations as l on l.id=td.location_id  
  ${search_query}
  ORDER BY c.masking_id, week_id`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    if (result.length > 0) {
      let fields = Object.keys(result[0]);

      let fileName = `td-forecast-${org.name}-date.csv`;
      let data = result;
      const json2csv = new Parser({
        fields
      });
      const csv = json2csv.parse(data);
      res.header('Content-Type', 'text/csv');
      res.attachment(fileName);
      return res.send(csv);
    } else {
      res.status(200).json({
        success: [{
          msg: `Data not found.`
        }]
      });
    }

  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - td forecast download error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.tdForecastLineChart = async (req, res) => {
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
    tdForecast,
    sequelize
  } = orgConnection(org.db_name);


  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  if (req.query.class_id) {
    let class_id = req.query.class_id;
    search_query = `WHERE td.class_id =:class_id`;
    replacement.class_id = class_id;
  }



  const sql = `SELECT  week_id,  demand FROM td_forecasts as td 
  join org_classes as c on c.id=td.class_id join org_locations as l on l.id=td.location_id  
  ${search_query} ORDER BY week_id`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    let week_id = [];
    let demand = [];
    if (result) {
      result.map((data, index) => {
        week_id.push(data.week_id);
        demand.push(data.demand);

      });
    }
    res.status(200).send({
      tdForecastLineChart: {
        week_id: week_id,
        demand: demand
      }
    });
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - td forecast line-chart error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.roiBoosterImport = async (req, res, next) => {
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

  let header = ['BoosterID', 'Headline', 'Summary', 'Deadline', 'DeadlineDescription', 'Value', 'Status', 'Viewed', 'Priority', 'ExtendedSummary', 'RecommendedActions', 'ActionButtonDisplay', 'ActionButtonPath', 'Date', 'OnHand', 'Sales'];

  const {
    roiBooster,
    roiPayload,
    sequelize
  } = orgConnection(org.db_name);

  try {
    const myFile = req.file;
    let csvData = [];
    const csv_data = () => new Promise(async (resolve, reject) => {
      await csv.parse(myFile.buffer.toString('utf-8'), {
        auto_parse: true,
        columns: true,
      }, async (error, data) => {
        if (error) {
          reject(error)
        }

        /***: Checking duplicate column :***/
        if (data.length > 0) {
          let new_header = Object.keys(data[0]);
          new_header.map((d, i) => {
            if (d.trim() != header[i].trim()) {
              res.status(200).json({
                errors: [{
                  msg: `The column name of sample download file should be remain same.`
                }]
              });
              reject(`The column name of sample download file should be remain same.`)
              return;
            }
          });
        }

        let cData = [];
        let booster = [];
        let payload = [];

        data.map(async v => {
          /***:- Remove space from csv column -:***/
          if (v) {
            v = trimObj(v);
          }

          booster.push({
            organization_id: org.id,

            booster_id: v.BoosterID,
            head_line: v.Headline,
            summary: v.Summary,
            dead_line: v.Deadline,
            deadline_description: v.DeadlineDescription,
            value: v.Value,
            status: v.Status,
            viewed: v.Viewed,
            priority: v.Priority,
            extended_summary: v.ExtendedSummary,
            recommended_actions: v.RecommendedActions,
            action_button_display: v.ActionButtonDisplay,
            action_button_path: v.ActionButtonPath
          });

          payload.push({
            organization_id: org.id,
            roi_booster_id: null,
            date: v.Date,
            on_hand: v.OnHand,
            sale: v.Sales
          });
        });

        cData.push({
          booster: booster,
          payload: payload
        })
        resolve(cData);
      })
    });


    await csv_data().then(async (data) => {


      let csvData = await data;

      let dataImport = new Promise(async (resolve, reject) => {

        csvData[0].booster.map(async (csv, index) => {
          let load = csvData[0].payload[index];

          /***:- set dead line null if error  -:***/
          if (date.isValid(csv.dead_line, 'MM-DD-YYYY HH:mm:ss')) {
            const parseDeadLine = date.parse(csv.dead_line, 'MM-DD-YYYY HH:mm:ss');
            if (isNaN(parseDeadLine)) {
              csv.dead_line = null;
            }
            csv.dead_line = date.format(parseDeadLine, 'YYYY/MM/DD HH:mm:ss')
          } else if (date.isValid(csv.dead_line, 'MM-D-YYYY HH:mm:ss')) {
            const parseDeadLine = date.parse(csv.dead_line, 'MM-D-YYYY HH:mm:ss');
            if (isNaN(parseDeadLine)) {
              csv.dead_line = null;
            }
            csv.dead_line = date.format(parseDeadLine, 'YYYY/MM/DD HH:mm:ss')
          } else if (date.isValid(csv.dead_line, 'M-DD-YYYY HH:mm:ss')) {
            const parseDeadLine = date.parse(csv.dead_line, 'M-DD-YYYY HH:mm:ss');
            if (isNaN(parseDeadLine)) {
              csv.dead_line = null;
            }
            csv.dead_line = date.format(parseDeadLine, 'YYYY/MM/DD HH:mm:ss')
          } else if (date.isValid(csv.dead_line, 'M-D-YYYY HH:mm:ss')) {
            const parseDeadLine = date.parse(csv.dead_line, 'M-D-YYYY HH:mm:ss');
            if (isNaN(parseDeadLine)) {
              csv.dead_line = null;
            }
            csv.dead_line = date.format(parseDeadLine, 'YYYY/MM/DD HH:mm:ss')
          } else {
            csv.dead_line = null;
          };

          let Date_filter = (load.date).split('|');
          let OnHand = (load.on_hand).split('|');
          let Sales = (load.sale).split('|');

          let status = csv.status.trim().toLowerCase();
          csv.status = status == 'active' ? '1' : '7';

          let viewed = csv.viewed.trim().toLowerCase();
          csv.viewed = viewed == 'true' ? '1' : '0';

          let priority = csv.priority.trim().toLowerCase();
          await db.Status.findOne({
            where: {
              status: priority
            }
          }).then(async (pr) => {
            if (pr) {
              csv.priority = await pr.id.toString();
            } else {
              csv.priority = '8';
            }
          }).catch((err) => {
            let msg = `${process.env.SERVER_VERSION} - status find error : ${err.message}`;
            logger.error(msg);

            console.log(msg)
          });


          /***:- Insert new product -:****/
          await roiBooster.findOne({
            where: {
              "booster_id": csv.booster_id
            }
          }).then(async (old_booster) => {
            if (!old_booster) {
              await roiBooster.create(csv).then((booster) => {
                if (booster) {
                  console.log('new inserted TD id : ' + booster.id);
                }
                if (Date_filter.length > 0) {
                  Date_filter.map(async (wkid, i) => {

                    let on_hand = (OnHand[i]) ? OnHand[i] : null;
                    let sale = (Sales[i]) ? Sales[i] : null;
                    if (on_hand || sale) {
                      let pay = {
                        roi_booster_id: booster.id,
                        date: wkid,
                        on_hand: (OnHand[i]) ? OnHand[i] : null,
                        sale: (Sales[i]) ? Sales[i] : null
                      };
                      await roiPayload.create(pay);
                    }

                  });
                }

              }).catch((err) => {
                logger.error(`${process.env.SERVER_VERSION} - new  booster error : ${err.message}`);
              });
            } else {
              roiBooster.update(csv, {
                where: {
                  id: old_booster.id
                }
              }).then(async booster => {
                console.log('updated booster id : ' + old_booster.id);

                /***:- delete old payload -:***/
                await roiPayload.destroy({
                  where: {
                    "roi_booster_id": old_booster.id
                  }
                }).then((result) => {
                  /***:- insert latest payload -:***/
                  if (Date_filter.length > 0) {
                    Date_filter.map(async (wkid, i) => {
                      let on_hand = (OnHand[i]) ? OnHand[i] : null;
                      let sale = (Sales[i]) ? Sales[i] : null;
                      if (on_hand || sale) {
                        let pay = {
                          roi_booster_id: booster.id,
                          date: wkid,
                          on_hand: (OnHand[i]) ? OnHand[i] : null,
                          sale: (Sales[i]) ? Sales[i] : null
                        };
                        await roiPayload.create(pay);
                      }

                    });
                  }

                }).catch((err) => {
                  logger.error(`${process.env.SERVER_VERSION} - payload delete error : ${err.message}`);
                });

              }).catch(err => {
                let msg = `${process.env.SERVER_VERSION} -  roiBooster update error : ${err.message}`;
                logger.error(msg);
                res.status(200).send({
                  "errors": [{
                    "msg": msg
                  }]
                });
              });
            }
          });
        });
        resolve(1);
      });

      await dataImport.then(async (val) => {

        let logMsg = {
          public_key: false,
          user_id: req.user_id,
          page_id: 26,
          event: 'Visit',
          detail: 'Imported roi booster data',
          logger_text: 'One user import roi booster data',
          errorType: 'success'
        }
        await userLog(logMsg);


        res.status(200).send({
          "success": [{
            "msg": "You've imported the Roi Booster data successfully."
          }]
        });
      });

    });


  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} - error : ${JSON.stringify(error)}`;
    logger.error(msg);
    next(msg)
  }
}

exports.roiBoosterList = async (req, res) => {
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

  let limit = req.query.limit,
    offset = req.query.offset;

  var search_query = '';

  var replacement = {
    offset: parseInt(offset),
    limit: parseInt(limit),
    org_id: org.id,
  };
  var count_replacement = {
    org_id: org.id,
  };
  search_query = `WHERE roi.status =:status`;
  replacement.status = '1';
  count_replacement.status = '1';

  var total_week_id_value = await tdActualAuvSum(date, org.db_name);

  console.log('total_week_id_value', total_week_id_value)
  let logMsg = {
    public_key: false,
    user_id: req.user_id,
    page_id: 7,
    event: 'Visit',
    detail: 'Visited roi booster list',
    logger_text: 'One user visited roi booster list',
    errorType: 'success'
  }

  const sql = `SELECT roi.id, roi.head_line, roi.summary,roi.deadline_description,roi.value,roi.viewed,roi.priority,
  pr.status as priority
  FROM ${db_name}.roi_boosters as roi

 INNER JOIN ${process.env.DB_DATABASE}.statuses as pr ON roi.priority = pr.id
  
  ${search_query}
  ORDER BY roi.value desc
  LIMIT :limit OFFSET :offset`;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    /***:- total count -:***/
    const sql = `SELECT count(roi.id) as total_count FROM roi_boosters as roi ${search_query}`;
    await sequelize.query(sql, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async booster_count => {

      await sequelize.query(`SELECT sum(value) as total_value FROM roi_boosters where status='1'`, {
        type: sequelize.QueryTypes.SELECT
      }).then(async value_sum => {
        let total_roi_booster_sum = value_sum[0].total_value;
        let opt_per = ((1 - (total_roi_booster_sum / total_week_id_value)) * 100).toFixed();

        //set log
        await userLog(logMsg);

        return res.status(200).send({
          roiBoosterList: await result,
          total_count: booster_count[0].total_count,
          total_value: total_roi_booster_sum,
          optimized_percentage: opt_per
        });
      });
    });



  }).catch(async (err) => {

    let msg = `${process.env.SERVER_VERSION} - Roi booster list error : ${err.message}`;
    logger.error(msg);
    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.roiBoosterDetail = async (req, res) => {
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
    sequelize,
    roiBooster
  } = orgConnection(org.db_name);


  var db_name = `${org.db_name}`;
  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  let logMsg = {
    public_key: false,
    user_id: req.user_id,
    page_id: 8,
    event: 'Visit',
    detail: 'Visited roi booster detail',
    logger_text: 'One user visited roi booster detail',
    errorType: 'success'
  }

  if (req.body.booster_id) {
    let booster_id = req.body.booster_id;
    search_query = `WHERE roi.id =:booster_id`;
    replacement.booster_id = booster_id;

    await roiBooster.update({
      viewed: '1'
    }, {
      where: {
        id: booster_id
      }
    }).then(booster => {
      console.log('booster updated successfully.');
      //
    }).catch(err => {

      let msg = `${process.env.SERVER_VERSION} - Roi booster update error : ${err.message}`;
      logger.error(msg);

      res.status(200).send({
        errors: [{
          msg: msg
        }]
      });
    });


  }


  const sql = `SELECT roi.*,
  pr.status as priority
  FROM ${db_name}.roi_boosters as roi
  INNER JOIN ${process.env.DB_DATABASE}.statuses as pr ON roi.priority = pr.id
  ${search_query} LIMIT 1`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (result) => {
    await userLog(logMsg);

    if (result.length > 0) {

      if (result[0].dead_line) {
        result[0].dead_line = date.format(new Date(result[0].dead_line), 'MM-DD-YYYY HH:mm:ss');
      }

      let booster_id = result[0].id
      const sql = `SELECT * FROM roi_payloads where roi_booster_id =:roi_booster_id`;

      await sequelize.query(sql, {
        replacements: {
          roi_booster_id: booster_id
        },
        type: sequelize.QueryTypes.SELECT
      }).then(async (booster_count) => {


        let date = [];
        let on_hand = [];
        let sale = [];
        if (booster_count) {
          booster_count.map((data, index) => {
            date.push(data.date);
            on_hand.push(data.on_hand);
            sale.push(data.sale);

          });
        }

        return res.status(200).send({
          reorderList: await result,
          date: date,
          on_hand: on_hand,
          sale: sale
        });


      })
    } else {
      return res.status(200).send({
        reorderList: await result,
        date: [],
        on_hand: [],
        sale: []
      });
    }

  }).catch(async (err) => {
    let msg = `${process.env.SERVER_VERSION} - Roi booster detail error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.roiBoosterDismiss = async (req, res) => {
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
    sequelize,
    roiBooster
  } = orgConnection(org.db_name);

  var db_name = `${org.db_name}`;

  roiBooster.update({
    organization_id: org.id,
    usefulness: 'not insightful',
    resolution: 'user dismissed',
    dismiss_by: req.user_id,
    status: '7'
  }, {
    where: {
      organization_id: org.id,
      id: req.body.booster_id
    }
  }).then(user => {
    res.status(200).send({
      "success": [{
        "msg": "You've dismissed the roi booster successfully."
      }]
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - Roi booster detail error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.reorderSearchList = async (req, res) => {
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

  const sql = `SELECT distinct ocd.meta_id, om.meta_name FROM org_class_details as ocd join org_metas as om on ocd.local_meta_id=om.id WHERE meta_type='h2' order by om.meta_name asc`;
  await sequelize.query(sql, {

    type: sequelize.QueryTypes.SELECT
  }).then(async (product_type) => {

    /***:- total count -:***/
    const sql_dist = `SELECT distinct masking_id,distributor_name  FROM org_distributors order by distributor_name asc`;
    await sequelize.query(sql_dist, {
      type: sequelize.QueryTypes.SELECT
    }).then(async distributor => {

      const sql_dist = `SELECT distinct id,brand_name  FROM org_brands order by brand_name asc`;
      await sequelize.query(sql_dist, {
        type: sequelize.QueryTypes.SELECT
      }).then(async brand_list => {
        let noReco = [{
            id: 1,
            name: 'No Reco'
          },
          {
            id: 2,
            name: 'Reco'
          }
        ];
        let predOOS = [{
            id: 1,
            name: 'Pred IS'
          },
          {
            id: 2,
            name: 'Pred OOS'
          }
        ];

        //location list
        const sql_dist = `SELECT distinct id,location_name  FROM org_locations where status_id='1' order by location_name asc `;
        await sequelize.query(sql_dist, {
          type: sequelize.QueryTypes.SELECT
        }).then(async locations => {
          res.status(200).send({
            distributors: await distributor,
            product_types: await product_type,
            brands: await brand_list,
            locations: await locations,
            noReco: noReco,
            predOos: predOOS
          });
        }).catch((err) => {
          let msg = `${process.env.SERVER_VERSION} - location list error : ${err.message}`;
          logger.error(msg);

          res.status(200).json({
            errors: [{
              msg: msg
            }]
          });
        })
      }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} - brand list error : ${err.message}`;
        logger.error(msg);

        res.status(200).json({
          errors: [{
            msg: msg
          }]
        });
      });
    }).catch((err) => {
      let msg = `${process.env.SERVER_VERSION} - distributor list error : ${err.message}`;
      logger.error(msg);

      res.status(200).json({
        errors: [{
          msg: msg
        }]
      });
    });
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - product type list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.reorderSubTypeList = async (req, res) => {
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

  let product_id = req.body.product_id;


  const sql_dist = `SELECT distinct ocd.meta_id, om.meta_name FROM org_class_details as ocd join org_metas as om on ocd.local_meta_id=om.id join org_class_details as ocd1 on ocd.class_id=ocd1.class_id WHERE ocd.meta_type='h3' and ocd1.meta_type='h2' and ocd1.meta_id in (${product_id.toString()}) order by om.meta_name`;
  await sequelize.query(sql_dist, {
    type: sequelize.QueryTypes.SELECT
  }).then(async product_sub_type => {

    res.status(200).send({
      sub_types: await product_sub_type,

    });
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} - reorder sub-type  list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.reorderList = async (req, res) => {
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
    sequelize,
    tdForecast
  } = orgConnection(org.db_name);

  var db_name = `${org.db_name}`;

  let limit = req.query.limit,
    offset = req.query.offset;

  var search_query = '';

  var replacement = {
    offset: parseInt(offset),
    limit: parseInt(limit),
    org_id: org.id,
  };
  var count_replacement = {
    org_id: org.id,
  };

  let logMsg = {
    public_key: false,
    user_id: req.user_id,
    page_id: 10,
    event: 'Visit',
    detail: 'Visit Order ',
    logger_text: 'One user visited order ',
    errorType: 'success'
  }

  let filter_data = [];
  let bu_week_id = await latestBuActualWeek(sequelize);
  let distributor = req.body.distributor_id;

  if (distributor.length > 0) {
    let distributor_id = [];
    let value = [];

    for (const iterator of distributor) {
      distributor_id.push(iterator.id);
      value.push(iterator.value);
    }
    filter_data.push({
      distributors: value
    })

    if (distributor_id.length > 0) {
      search_query = search_query.concat(` AND d.masking_id IN(:distributor_id)`);
      replacement.distributor_id = distributor_id;
      count_replacement.distributor_id = distributor_id;
    }
  }


  //brand search
  let brands = req.body.brand_id;
  if (brands.length > 0) {
    let brand_id = [];
    let value = [];
    for (const iterator of brands) {
      brand_id.push(iterator.id);
      value.push(iterator.value);
    }
    filter_data.push({
      brands: value
    })

    if (brand_id.length > 0) {
      search_query = search_query.concat(` AND p.brand_id IN(:brand_id)`);
      replacement.brand_id = brand_id;
      count_replacement.brand_id = brand_id;
    }
  }

  //location serach
  let locations = req.body.location_id;
  if (locations.length > 0) {
    let location_id = [];
    let value = [];
    for (const iterator of locations) {
      location_id.push(iterator.id);
      value.push(iterator.value);
    }
    filter_data.push({
      locations: value
    })

    if (location_id.length > 0) {
      search_query = search_query.concat(` AND reorders.location_id IN(:location_id)`);
      replacement.location_id = location_id;
      count_replacement.location_id = location_id;
    }
  }

  let product = req.body.product_type_id;
  let sub_type = req.body.sub_type_id;

  if (product.length > 0 && sub_type.length > 0) {
    //products
    let product_id = [];
    let product_value = [];
    for (const iterator of product) {
      product_id.push(iterator.id);
      product_value.push(iterator.value);
    }
    filter_data.push({
      products: product_value
    })

    //sub type 
    let sub_type_id = [];
    let sub_type_value = [];
    for (const iterator of sub_type) {
      sub_type_id.push(iterator.id);
      sub_type_value.push(iterator.value);
    }
    filter_data.push({
      sub_types: sub_type_value
    })

    let sub_type_list = await clasIdForH3SubTypeProductList(sequelize, product_id, sub_type_id);

    if (sub_type.length > 0) {
      search_query = search_query.concat(` AND p.class_id IN(:class_id)`);
      replacement.class_id = sub_type_list;
      count_replacement.class_id = sub_type_list;
    }
  } else if (product.length > 0 && sub_type.length == 0) {

    //products
    let product_id = [];
    let product_value = [];
    for (const iterator of product) {
      product_id.push(iterator.id);
      product_value.push(iterator.value);
    }
    filter_data.push({
      products: product_value
    })

    let productList = await clasIdForH2Productlist(sequelize, product_id);

    if (productList.length > 0) {
      search_query = search_query.concat(` AND p.class_id IN(:class_id)`);
      replacement.class_id = productList;
      count_replacement.class_id = productList;
    }
  }

  let no_reco_data = req.body.no_reco;
  if (no_reco_data) {
    let no_reco = no_reco_data.id;
    filter_data.push({
      no_reco: no_reco_data.value
    })


    if (no_reco == 1) {
      search_query = search_query.concat(` AND reorders.raw_receipts <=0`);
    } else if (no_reco == 2) {
      search_query = search_query.concat(` AND  reorders.raw_receipts >0`);
    }
  }

  let join = '';
  let pred_oos_data = req.body.pred_oos;
  if (pred_oos_data) {
    let pred_oos = pred_oos_data.id;

    filter_data.push({
      pred_oos: pred_oos_data.value
    })


    if (pred_oos == 1) {
      search_query = search_query.concat(` AND reorders.on_hand>0`);
    } else if (pred_oos == 2) {
      search_query = search_query.concat(` AND reorders.on_hand <=0`);
      /* join = ` JOIN  bu_actuals as bu on reorders.item_id =bu.item_id `;
       search_query = search_query.concat(` AND reorders.week_id='${bu_week_id}' and bu.week_id='${bu_week_id}' and reorders.on_hand=0`);*/
    }
  }

  let week_of_creation = req.body.week_of_creation;
  if (week_of_creation) {
    search_query = search_query.concat(` AND reorders.week_of_creation =:week_of_creation`);
    replacement.week_of_creation = week_of_creation;
    count_replacement.week_of_creation = week_of_creation;
  }

  if (filter_data.length > 0) {

    let msg = `${process.env.SERVER_VERSION} -  One user filter the order list with following information : \'${JSON.stringify(filter_data)}\' `;
    logMsg.event = 'Filter';
    logMsg.detail = msg;
    logMsg.logger_text = msg;

    await userLog(logMsg);
  } else {
    await userLog(logMsg);
  }


  var orderList = [];
  var counter = 1;

  const sql = `SELECT d.distributor_name, brnd.brand_name, p.product_name, reorders.raw_receipts as reco_order, reorders.planned_receipts, reorders.on_hand, reorders.target_oh, (reorders.raw_receipts * reorders.auc) as order_cost, reorders.week_of_creation, reorders.item_id,
  (SELECT unit_sales FROM bu_actuals WHERE week_id LIKE '${bu_week_id}'
    and item_id = reorders.item_id limit 1) as unit_per_week,
  

  om.meta_name as product_type,

  om2.meta_name as product_sub_type,
  p.masking_id,
  loc.location_name

  FROM reorders 
  JOIN org_products as p ON p.id = reorders.item_id
  JOIN org_distributors as d ON d.id = p.distributor_id
  JOIN org_brands as brnd ON brnd.id = p.brand_id
  Join org_class_details as ocd on ocd.class_id = p.class_id
  join org_metas as om on ocd.local_meta_id = om.id
  join org_locations as loc on reorders.location_id = loc.id

  left Join org_class_details as ocd2 on ocd2.class_id = p.class_id
  left join org_metas as om2 on ocd2.local_meta_id = om2.id

  ${join}
  WHERE reorders.week_of_creation = (select max(reorders.week_of_creation) from reorders)
  and ocd.meta_type = 'h2'
  and ocd2.meta_type = 'h3'

  ${search_query}
  ORDER BY p.masking_id
  LIMIT :limit OFFSET :offset`;


  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (order) => {
    let orderData = await order;

    if (orderData.length > 0) {
      for (const iterator of orderData) {
        let d = iterator;
        if (d.reco_order <= 0) {
          d.reco_order = 0;
        }
        if (d.order_cost <= 0) {
          d.order_cost = 0;
        }

        let fcst_Growth_itemId = await fcstGrowthItemId(sequelize, iterator.item_id);
        d.fcst_growth = fcst_Growth_itemId;

        let reorder_wos = await reorderWOS(sequelize, d.on_hand, d.week_of_creation, d.item_id);
        d.wos = reorder_wos;

        orderList.push(d);
        counter++;
      }
    } else {
      return res.status(200).send({
        reorderList: [],
        total_count: 0
      });
    }

    /***:- total count -:***/
    const sql2 = `SELECT  count(reorders.item_id) as total_count  
                FROM reorders 
                JOIN org_products as p ON p.id = reorders.item_id
                JOIN org_distributors as d ON d.id = p.distributor_id
                JOIN org_brands as brnd ON brnd.id = p.brand_id
                Join org_class_details as ocd on ocd.class_id = p.class_id
                join org_metas as om on ocd.local_meta_id = om.id
                join org_locations as loc on reorders.location_id = loc.id

                left Join org_class_details as ocd2 on ocd2.class_id = p.class_id
                left join org_metas as om2 on ocd2.local_meta_id = om2.id
                ${join}
                WHERE reorders.week_of_creation = (select max(reorders.week_of_creation) from reorders)
                ${search_query}`;

    await sequelize.query(sql2, {
      replacements: count_replacement,
      type: sequelize.QueryTypes.SELECT
    }).then(async order_count => {
      let count = await order_count;

      return res.status(200).send({
        reorderList: orderList,
        total_count: count[0].total_count
      });

    })
  }).catch(async (err) => {
    let msg = `${process.env.SERVER_VERSION} -  reorder actual list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });
};



exports.reorderDownload = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }

  /***:- checking authentication -:***/
  let token = req.query.token;
  jwt.verify(token, config.secret, (err, decoded) => {
    if (err) {
      res.status(401).send({
        errors: [{
          msg: "You're not authorized."
        }]
      });
    }
  });


  let org = await getOrgPubKey(req.query.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  const {
    sequelize,
    tdForecast
  } = orgConnection(org.db_name);


  var db_name = `${org.db_name}`;

  let limit = req.query.limit,
    offset = req.query.offset;

  var search_query = '';

  var replacement = {
    org_id: org.id,
  };
  var count_replacement = {
    org_id: org.id,
  };

  let logMsg = {
    public_key: false,
    user_id: req.user_id,
    page_id: 10,
    event: 'Visit',
    detail: 'Visit Order ',
    logger_text: 'One user visited order ',
    errorType: 'success'
  }

  let filter_data = [];
  let bu_week_id = await latestBuActualWeek(sequelize);

  let distributor = (req.query.distributor_id) ? JSON.parse(req.query.distributor_id) : [];


  if (distributor.length > 0) {
    let distributor_id = [];
    let value = [];

    for (var iterator of distributor) {
      distributor_id.push(iterator.id);
      value.push(iterator.value);
    }
    filter_data.push({
      distributors: value
    })

    if (distributor_id.length > 0) {
      search_query = search_query.concat(` AND d.masking_id IN(:distributor_id)`);
      replacement.distributor_id = distributor_id;
      count_replacement.distributor_id = distributor_id;
    }
  }

  let brands = (req.query.brand_id) ? JSON.parse(req.query.brand_id) : [];

  if (brands.length > 0) {
    let brand_id = [];
    let value = [];
    for (const iterator of brands) {
      brand_id.push(iterator.id);
      value.push(iterator.value);
    }
    filter_data.push({
      brands: value
    })

    if (brand_id.length > 0) {
      console.log('brand_id.length', brand_id.length, brand_id);
      search_query = search_query.concat(` AND p.brand_id IN(:brand_id)`);
      replacement.brand_id = brand_id;
      count_replacement.brand_id = brand_id;
    }
  }


  let product = (req.query.product_type_id) ? JSON.parse(req.query.product_type_id) : [];
  let sub_type = (req.query.sub_type_id) ? JSON.parse(req.query.sub_type_id) : [];


  if (product.length > 0 && sub_type.length > 0) {
    //products
    let product_id = [];
    let product_value = [];
    for (const iterator of product) {
      product_id.push(iterator.id);
      product_value.push(iterator.value);
    }
    filter_data.push({
      products: product_value
    })



    //sub type 
    let sub_type_id = [];
    let sub_type_value = [];
    for (const iterator of sub_type) {
      sub_type_id.push(iterator.id);
      sub_type_value.push(iterator.value);
    }
    filter_data.push({
      sub_types: sub_type_value
    })

    let sub_type_list = await clasIdForH3SubTypeProductList(sequelize, product_id, sub_type_id);

    if (sub_type.length > 0) {
      search_query = search_query.concat(` AND p.class_id IN(:class_id)`);
      replacement.class_id = sub_type_list;
      count_replacement.class_id = sub_type_list;
    }
  } else if (product.length > 0 && sub_type.length == 0) {

    //products
    let product_id = [];
    let product_value = [];
    for (const iterator of product) {
      product_id.push(iterator.id);
      product_value.push(iterator.value);
    }
    filter_data.push({
      products: product_value
    })

    let productList = await clasIdForH2Productlist(sequelize, product_id);

    if (productList.length > 0) {
      search_query = search_query.concat(` AND p.class_id IN(:class_id)`);
      replacement.class_id = productList;
      count_replacement.class_id = productList;
    }
  }


  let no_reco_data = (req.query.no_reco) ? JSON.parse(req.query.no_reco) : "";

  if (no_reco_data) {
    let no_reco = no_reco_data.id;
    filter_data.push({
      no_reco: no_reco_data.value
    })

    if (no_reco == 1) {
      search_query = search_query.concat(` AND reorders.raw_receipts <=0`);
    } else if (no_reco == 2) {
      search_query = search_query.concat(` AND  reorders.raw_receipts >0`);
    }
  }

  let join = '';

  let pred_oos_data = (req.query.pred_oos) ? JSON.parse(req.query.pred_oos) : "";

  if (pred_oos_data) {
    let pred_oos = pred_oos_data.id;

    filter_data.push({
      pred_oos: pred_oos_data.value
    })

    if (pred_oos == 1) {
      search_query = search_query.concat(` AND reorders.on_hand>0`);
    } else if (pred_oos == 2) {
      search_query = search_query.concat(` AND reorders.on_hand <=0`);
    }
  }

  let week_of_creation = JSON.parse(req.query.week_of_creation);
  if (week_of_creation) {
    search_query = search_query.concat(` AND reorders.week_of_creation =:week_of_creation`);
    replacement.week_of_creation = week_of_creation;
    count_replacement.week_of_creation = week_of_creation;
  }

  if (filter_data.length > 0) {

    let msg = `${process.env.SERVER_VERSION} -  One user filter the order list with following information : \'${JSON.stringify(filter_data)}\' `;
    logMsg.event = 'Filter';
    logMsg.detail = msg;
    logMsg.logger_text = msg;

    await userLog(logMsg);
  } else {
    await userLog(logMsg);
  }


  var orderList = [];
  var counter = 1;

  const sql = `SELECT d.distributor_name as Vendor, brnd.brand_name as Brand,loc.location_name, p.product_name as ProductName,om.meta_name as ProductType, om2.meta_name as SubType, reorders.raw_receipts as RecoOrder, reorders.on_hand as OnHand, reorders.target_oh as TargetOH, (reorders.raw_receipts * reorders.auc) as OrderCost, reorders.week_of_creation as WeekOfCreation, reorders.item_id as ItemID,
  (SELECT unit_sales FROM bu_actuals WHERE week_id LIKE '${bu_week_id}'
    and item_id = reorders.item_id limit 1) as UnitPerWeek

  FROM reorders 
  JOIN org_products as p ON p.id = reorders.item_id
  JOIN org_locations as l ON l.id = reorders.location_id
  JOIN org_distributors as d ON d.id = p.distributor_id
  JOIN org_brands as brnd ON brnd.id = p.brand_id
  join org_locations as loc on reorders.location_id = loc.id
  Join org_class_details as ocd on ocd.class_id = p.class_id
  join org_metas as om on ocd.local_meta_id = om.id

  left Join org_class_details as ocd2 on ocd2.class_id = p.class_id
  left join org_metas as om2 on ocd2.local_meta_id = om2.id

  ${join}
  WHERE reorders.week_of_creation = (select max(reorders.week_of_creation) from reorders)
  and ocd.meta_type = 'h2'
  and ocd2.meta_type = 'h3'

  ${search_query}
  ORDER BY p.masking_id
  LIMIT 1000`;


  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (order) => {
    let orderData = await order;
    let data = [];

    if (orderData.length > 0) {
      for (const i of orderData) {
        let OrderCost = parseFloat(i.OrderCost);
        OrderCost = (OrderCost <= 0) ? 0 : parseFloat(OrderCost.toFixed(2));

        let wos = await reorderWOS(sequelize, i.OnHand, i.WeekOfCreation, i.ItemID);
        wos = (wos) ? wos : 0;

        let fcst = await fcstGrowthItemId(sequelize, i.ItemID);
        if (fcst == 'Infinity') {
          fcst = 0;
        } else {
          fcst = parseFloat(fcst.toFixed(3));
        }


        let d = {
          Vendor: i.Vendor,
          Brand: i.Brand,
          LocationName: i.location_name,
          ProductName: i.ProductName,
          ProductType: i.ProductType,
          SubType: i.SubType,
          RecoOrder: (i.RecoOrder <= 0) ? 0 : i.RecoOrder,
          CurrOH: i.OnHand,
          TgtOH: i.TargetOH,
          UnitPerWeek: i.UnitPerWeek,
          WOS: wos,
          FsctGrowth: fcst,
          OrderCost: OrderCost
        }
        orderList.push(d);
        counter++;
      }
      let fields = Object.keys(orderList[0]);
      let fileName = `reorder-import.csv`;
      const json2csv = new Parser({
        fields
      });
      const csv = json2csv.parse(orderList);
      res.header('Content-Type', 'text/csv');
      res.attachment(fileName);
      return res.send(csv);
    } else {
      return res.status(200).json({
        success: [{
          msg: `Data not found.`
        }]
      });
    }
  }).catch(async (err) => {
    let msg = `${process.env.SERVER_VERSION} -  reorder actual list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};

exports.reorderDownload1 = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(200).json({
      errors: errors.array()
    });
    return;
  }
  /***:- checking authentication -:***/
  let token = req.query.token;
  jwt.verify(token, config.secret, (err, decoded) => {
    if (err) {
      res.status(401).send({
        errors: [{
          msg: "You're not authorized."
        }]
      });
    }
  });

  let org = await getOrgPubKey(req.query.org_public_id);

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

  /***:- list bu actuals-:****/
  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  const sql = `SELECT  p.masking_id as ProductID, l.masking_id as LocationID, d.masking_id as DistributorID, r.week_id as WeekID, r.on_hand as OnHand, r.target_oh as TargetOH, r.raw_receipts as RawReceipt, r.auc as AUC,(r.raw_receipts * r.auc) as TotalPrice
  FROM reorders  as r
  JOIN org_products as p ON p.id = r.item_id
  JOIN org_locations as l ON l.id = r.location_id
  JOIN org_distributors as d ON d.id = p.distributor_id
  ${search_query}
  ORDER BY r.week_id `;
  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async (data) => {
    let result = await data;
    if (result.length > 0) {
      result.map((d, i) => {
        let TotalPrice = parseFloat(d.TotalPrice);
        d.TotalPrice = parseFloat(TotalPrice.toFixed(2));
        return d;
      });

      let fields = Object.keys(result[0]);
      let fileName = `reorder-${org.name}-date.csv`;

      const json2csv = new Parser({
        fields
      });
      const csv = json2csv.parse(result);
      res.header('Content-Type', 'text/csv');
      res.attachment(fileName);
      return res.send(csv);
    } else {
      res.status(200).json({
        success: [{
          msg: `Data not found.`
        }]
      });
    }
  }).catch((err) => {
    let msg = `${process.env.SERVER_VERSION} -  reorder list error : ${err.message}`;
    logger.error(msg);

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
  });

};


exports.h1List = async (req, res) => {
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
  var replacement = {
    org_id: org.id,
  };
  const {
    sequelize
  } = orgConnection(`${org.db_name}`);

  const sql = `SELECT DISTINCT ocd.meta_id,m.meta_name 
  FROM ${db_name}.org_class_details as ocd 
  JOIN ${process.env.DB_DATABASE}.metas as m on m.id=ocd.meta_id 
  where ocd.meta_type='h1'`

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async h1List => {
    res.status(200).send({
      h1List: await h1List
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  h1List  list error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.h2List = async (req, res) => {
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
  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  if (req.body.h1_meta_id) {
    let h1_meta_id = req.body.h1_meta_id;
    search_query = `AND ocd1.meta_id =:h1_meta_id`;
    replacement.h1_meta_id = h1_meta_id;
  }

  const {
    sequelize
  } = orgConnection(`${org.db_name}`);

  const sql = `SELECT DISTINCT ocd.meta_id, m.meta_name 
  FROM ${db_name}.org_class_details as ocd 
  JOIN ${process.env.DB_DATABASE}.metas as m on m.id=ocd.meta_id 
  JOIN ${db_name}.org_class_details as ocd1 on ocd.class_id = ocd1.class_id
  WHERE ocd.meta_type='h2' 
  AND ocd1.meta_type = 'h1'
   ${search_query}`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async h2List => {
    res.status(200).send({
      h2List: await h2List
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  h2List  list error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.h3List = async (req, res) => {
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
  var search_query = '';
  var replacement = {
    org_id: org.id,
  };

  if (req.body.h2_meta_id) {
    let h2_meta_id = req.body.h2_meta_id;
    search_query = `AND ocd1.meta_id =:h2_meta_id`;
    replacement.h2_meta_id = h2_meta_id;
  }

  const {
    sequelize
  } = orgConnection(`${org.db_name}`);

  let sql = `SELECT DISTINCT ocd.class_id, m.meta_name 
  FROM ${db_name}.org_class_details as ocd 
  join ${process.env.DB_DATABASE}.metas as m on m.id=ocd.meta_id 
  join ${db_name}.org_class_details as ocd1 on ocd.class_id=ocd1.class_id 
  where ocd.meta_type='h3' 
  and ocd1.meta_type='h2' ${search_query}`;

  await sequelize.query(sql, {
    replacements: replacement,
    type: sequelize.QueryTypes.SELECT
  }).then(async h2List => {
    res.status(200).send({
      h3List: await h2List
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

exports.buWoc = async (req, res) => {
  // bu forecast week of ceration list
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
  } = orgConnection(`${org.db_name}`);

  let sql = `SELECT DISTINCT week_of_creation FROM bu_forecasts`;

  await sequelize.query(sql, {
    type: sequelize.QueryTypes.SELECT
  }).then(async WOC => {

    WOC.map((d, i) => {
      d.label = (d.week_of_creation.replace('_', '/')).toString();
    });
    res.status(200).send({
      woc: await WOC
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  bu week_of_creation  list error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.tdWoc = async (req, res) => {
  // td forecast week of ceration list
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
  } = orgConnection(`${org.db_name}`);

  let sql = `SELECT DISTINCT week_of_creation FROM td_forecasts`;

  await sequelize.query(sql, {
    type: sequelize.QueryTypes.SELECT
  }).then(async WOC => {

    WOC.map((d, i) => {
      d.label = (d.week_of_creation.replace('_', '/')).toString();
    });
    res.status(200).send({
      woc: await WOC
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  td week_of_creation  list error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.roWoc = async (req, res) => {
  // reorders week of ceration list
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
  } = orgConnection(`${org.db_name}`);

  let sql = `SELECT DISTINCT week_of_creation FROM reorders`;

  await sequelize.query(sql, {
    type: sequelize.QueryTypes.SELECT
  }).then(async WOC => {

    WOC.map((d, i) => {
      d.label = (d.week_of_creation.replace('_', '/')).toString();
    });
    res.status(200).send({
      woc: await WOC
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  ro list week_of_creation   error : ${err.message}`;
    logger.error(msg);


    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.tdWeekId = async (req, res) => {
  // reorders week of ceration list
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
  } = orgConnection(`${org.db_name}`);

  let data = [];

  let sql = `SELECT DISTINCT week_id FROM td_actuals ORDER BY week_id  DESC LIMIT 1`;
  await sequelize.query(sql, {
    type: sequelize.QueryTypes.SELECT
  }).then(async WI => {

    if (WI.length > 0) {
      WI.map((d, i) => {

        // d.label = (d.week_id.replace('_', '/')).toString();
        let w = (d.week_id).split("_");
        let y = w[0];
        let dd = (parseInt(w[1]) + 1).toString();
        d.old_week_id = d.week_id;
        d.new_week_id = `${y}_${dd}`;

        data.push({
          week_id: d.week_id,
          import_type: 1
        });
        data.push({
          week_id: `${y}_${dd}`,
          import_type: 2
        });
      });
    } else {
      const now = new Date();
      let year = date.format(now, 'YYYY-M-D');
      let sql = `SELECT DISTINCT WeekID FROM fiscal_cals WHERE Date ='${year}' Limit 1`;

      await db.sequelize.query(sql, {
        type: sequelize.QueryTypes.SELECT
      }).then(async WI => {
        let week_id = WI[0].WeekID;
        let w = week_id.split("_");
        let y = w[0];

        let sql = `SELECT DISTINCT WeekID FROM fiscal_cals WHERE WeekID >='${y}_01' and WeekID <='${week_id}'`;

        await db.sequelize.query(sql, {
          type: sequelize.QueryTypes.SELECT
        }).then(async fiscal_cals => {
          fiscal_cals.map((d, i) => {
            data.push({
              week_id: d.WeekID,
              import_type: 3
            });
          });
        })
      })
    }

    res.status(200).send({
      weekId: data
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  tdWeekId list  error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.buWeekId = async (req, res) => {
  // reorders week of ceration list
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
  } = orgConnection(`${org.db_name}`);

  let data = [];

  let sql = `SELECT DISTINCT week_id FROM bu_actuals ORDER BY week_id  DESC LIMIT 1`;
  await sequelize.query(sql, {
    type: sequelize.QueryTypes.SELECT
  }).then(async WI => {

    if (WI.length > 0) {
      WI.map((d, i) => {
        // d.label = (d.week_id.replace('_', '/')).toString();
        let w = (d.week_id).split("_");
        let y = w[0];
        let dd = (parseInt(w[1]) + 1).toString();
        d.old_week_id = d.week_id;
        d.new_week_id = `${y}_${dd}`;

        data.push({
          week_id: d.week_id,
          import_type: 1
        });
        data.push({
          week_id: `${y}_${dd}`,
          import_type: 2
        });
      });
    } else {
      const now = new Date();
      let year = date.format(now, 'YYYY-M-D');
      let sql = `SELECT DISTINCT WeekID FROM fiscal_cals WHERE Date ='${year}' Limit 1`;

      await db.sequelize.query(sql, {
        type: sequelize.QueryTypes.SELECT
      }).then(async WI => {
        let week_id = WI[0].WeekID;
        let w = week_id.split("_");
        let y = w[0];

        let sql = `SELECT DISTINCT WeekID FROM fiscal_cals WHERE WeekID >='${y}_01' and WeekID <='${week_id}'`;

        await db.sequelize.query(sql, {
          type: sequelize.QueryTypes.SELECT
        }).then(async fiscal_cals => {

          fiscal_cals.map((d, i) => {
            data.push({
              week_id: d.WeekID,
              import_type: 3
            });
          });
        })
      })
    }

    res.status(200).send({
      weekId: data
    });
  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} -  bu week id list error : ${err.message}`;
    logger.error(msg);

    res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.forecastTable = async (req, res) => {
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

  let filter_data = [];

  let show_in = req.body.show_in;
  if (show_in) {
    filter_data.push({
      show_in: show_in
    });
  }

  let start_quarter = req.body.start_quarter;
  if (start_quarter) {
    filter_data.push({
      start_quarter: start_quarter
    });
  }

  let end_quarter = req.body.end_quarter;
  if (end_quarter) {
    filter_data.push({
      end_quarter: end_quarter
    });

  }
  let left_menu = req.body.left_menu;
  if (left_menu) {
    filter_data.push({
      leftMenu: left_menu
    });

  }

  let WeekCount = await countWeek(req, org);
  let WeekID = [];

  if (WeekCount.length > 13) {
    let msg = '';
    if (show_in == 'weekly') {
      msg = `You have selected week. You can not select more than one quater.`;
    } else if (show_in == 'month') {
      msg = `You have selected month. So you can not select more than three quater.`;
    } else if (show_in == 'quater') {
      msg = `You can not select more than 13 quater.`;
    }

    res.status(200).json({
      errors: [{
        msg: msg
      }]
    });
    return;
  } else if (WeekCount.length == 13) {
    WeekID = WeekCount;
  } else {
    WeekID = await latestWeekID();
  }


  let main_version = req.body.main_version;
  if (main_version) {
    filter_data.push({
      main_version: main_version
    });
  }


  let compare_version = req.body.compare_version;
  if (compare_version) {
    filter_data.push({
      compare_version: compare_version
    });
  }

  var act1;
  var act2;
  if (main_version == 'actual') {
    act1 = await tableActual(req, org, WeekID);
  } else if (main_version == 'auto') {
    act1 = await tableAuto(req, org, WeekID);

  }

  if (compare_version == 'actual') {
    act2 = await tableActual(req, org, WeekID);

  } else if (compare_version == 'auto') {
    act2 = await tableAuto(req, org, WeekID);
  }

  //forecast graph
  let graphData = [];
  let graph = await forecastTableGraph(req, org, WeekID);

  if (graph) {
    graphData = graph;
  }


  let logMsg = {
    public_key: false,
    user_id: req.user_id,
    page_id: 9,
    event: 'Filter',
    detail: 'Visit Forecast',
    logger_text: 'One user visited forecast ',
    errorType: 'success'
  }
  if (filter_data.length > 0) {
    let msg = `${process.env.SERVER_VERSION} -  One user filter the forecast list with following information : \'${JSON.stringify(filter_data)}\' `;
    logMsg.event = 'Filter';
    logMsg.detail = msg;
    logMsg.logger_text = msg;
    await userLog(logMsg);
  } else {
    await userLog(logMsg);
  }



  let forecastValue = [];
  let forecastRow = [];
  let forecastColumn = [];



  if (Object.keys(act1).length != 0) {

    for (let index1 = 0; index1 < act1.forecastValue.length; index1++) {
      const element1 = act1.forecastValue[index1];

      let key1 = Object.keys(element1);
      let key_week_id1 = key1[0];

      for (let index2 = 0; index2 < act2.forecastValue.length; index2++) {
        const element2 = act2.forecastValue[index2];
        let key2 = Object.keys(element2);
        let key_week_id2 = key2[0];

        if (key_week_id1 == key_week_id2) {

          //added for dotted graph
          let graphKey = '';
          if (element1[key_week_id1][0].graph_key == 'actual' && element2[key_week_id2][0].graph_key == 'actual') {
            graphKey = 'actual';
          } else {
            graphKey = 'auto';
          }

          let val = {
            [key_week_id1]: {
              unit_sales: {
                main_version: element1[key_week_id1][0].unit_sales,
                compare_version: element2[key_week_id2][0].unit_sales,
                differences: (element1[key_week_id1][0].unit_sales - element2[key_week_id2][0].unit_sales) / element2[key_week_id2][0].unit_sales * 100
              },
              sales: {
                main_version: element1[key_week_id1][0].sales,
                compare_version: element2[key_week_id2][0].sales,
                differences: (element1[key_week_id1][0].sales - element2[key_week_id2][0].sales) / element2[key_week_id2][0].sales * 100
              },
              receipts: {
                main_version: element1[key_week_id1][0].receipts,
                compare_version: element2[key_week_id2][0].receipts,
                differences: (element1[key_week_id1][0].receipts - element2[key_week_id2][0].receipts) / element2[key_week_id2][0].receipts * 100
              },
              on_hand: {
                main_version: element1[key_week_id1][0].on_hand,
                compare_version: element2[key_week_id2][0].on_hand,
                differences: (element1[key_week_id1][0].on_hand - element2[key_week_id2][0].on_hand) / element2[key_week_id2][0].on_hand * 100
              },
              wos: {
                main_version: element1[key_week_id1][0].wos,
                compare_version: element2[key_week_id2][0].wos,
                differences: (element1[key_week_id1][0].wos - element2[key_week_id2][0].wos) / element2[key_week_id2][0].wos * 100
              },

              color: {
                //   main_version_color: (element1[key_week_id1][0].color) ? element1[key_week_id1][0].color : '',
                //   compare_version_color: (element2[key_week_id2][0].color) ? element2[key_week_id2][0].color : '',
                main_version_color: '',
                compare_version_color: '',
              },
              graph_key: graphKey
            }
          };
          forecastValue.push(val);
        }

      }

    }



    let forecastRow1 = act1.forecastRow;
    let forecastRow2 = act2.forecastRow;
    if (forecastRow1.length > 0) {
      forecastRow = forecastRow1;
    } else if (forecastRow2.length > 0) {
      forecastRow = forecastRow2;
    }
    let forecastColumn1 = act1.forecastColumn;
    let forecastColumn2 = act2.forecastColumn;
    if (forecastColumn1.length > 0) {
      forecastColumn = forecastColumn1;
    } else if (forecastColumn2.length > 0) {
      forecastColumn = forecastColumn2;
    }

    return res.status(200).send({
      forecastValue: forecastValue,
      forecastRow: forecastRow,
      forecastColumn: forecastColumn,
      forecastGraph: graphData
    });
  } else {
    return res.status(200).send({
      forecastValue: forecastValue,
      forecastRow: forecastRow,
      forecastColumn: forecastColumn,
      forecastGraph: graphData
    });
  }

};

exports.validate = (method) => {
  switch (method) {

    case 'buList':
    case 'buForecastList':
    case 'tdActualList':
    case 'tdForecastList':
    case 'reorderList':
    case 'reorderSearchList':
    case 'h1List':
    case 'h2List':
    case 'h3List':
    case 'buWoc':
    case 'tdWoc':
    case 'roWoc':
    case 'buWeekId':
    case 'tdWeekId':
    case 'producImport':
    case 'roiBoosterImport':
    case 'forecastTable': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ];
    }
    case 'tdActualImport':
    case 'buActualImport': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('update_confirmed').not().isEmpty().withMessage("Please provide update confirmation.")
      ];
    }
    case 'reorderSubTypeList': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('product_id').not().isEmpty().withMessage("Please provide product id.")
      ];
    }

    case 'productList':
    case 'roiBoosterList': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('limit').not().isEmpty().withMessage("limit is required"),
        check('offset').not().isEmpty().withMessage("offset is required")
      ]
    }

    case 'roiBoosterDetail':
    case 'roiBoosterDismiss': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        check('booster_id').not().isEmpty().withMessage("Please provide booster id.")
      ];
    }

    case 'tdForecastLineChart': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        query('class_id').not().isEmpty().withMessage("Please provide class id."),
      ];
    }
    case 'buForecastLineChart': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        query('item_id').not().isEmpty().withMessage("Please provide item id."),
      ];
    }
    case 'tdForecastDownload':
    case 'buForecastDownload': {
      return [
        query('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        query('token').not().isEmpty().withMessage("Please provide authentication token.")
      ];
    }
    case 'reorderDownload': {
      return [
        query('org_public_id').not().isEmpty().withMessage("Please provide organization public id."),
        query('token').not().isEmpty().withMessage("Please provide authentication token."),
        query('limit').not().isEmpty().withMessage("limit is required"),
        query('offset').not().isEmpty().withMessage("offset is required")
      ];
    }
  }
};