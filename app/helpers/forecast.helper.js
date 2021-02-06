const db = require("../models");
const orgConnection = require("../models/org_models");

const date = require('date-and-time');

const logger = require("../helpers/logging");



exports.tableActual = async (req, org, WeekID) => new Promise(async (resolve, reject) => {

    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let data = [];

    var search_query = '';
    var replacement = {};

    if (req.body.class_id) {
        let class_id = req.body.class_id;

        if (typeof class_id == 'string') {
            search_query = `and oc.masking_id LIKE :class_id`;
            replacement.class_id = `%${class_id}%`;
        } else {
            search_query = ` and oc.masking_id in(:class_id)`;
            replacement.class_id = class_id;
        }
    }

    let location = req.body.location_id;
    if (location) {
        if (location != 'all') {
            let location_id = location;
            search_query = search_query.concat(` and td.location_id in(:location_id)`);
            replacement.location_id = location_id;
        }
    }

    var forecast_row = [];
    var forecast_col = [];
    var tbl = [];

    let WI = WeekID;
    if (WI.length > 0) {

        let sumKP = new Promise(async (resolve, reject) => {

            let counter = 1;

            for (let i = 0; i < WI.length; i++) {
                const d = WI[i];

                let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(on_hand) as on_hand FROM td_actuals as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' ${search_query}`;

                await sequelize.query(sql, {
                    replacements: replacement,
                    type: sequelize.QueryTypes.SELECT
                }).then(async WI_sum => {
                    let sum_data = await WI_sum;

                    if (i == 0) {
                        let keys = sum_data[0];
                        let forecast_rows = Object.keys(keys);
                        forecast_rows.map((data, i) => {
                            let dd = {
                                key: data,
                                value: (data.replace(/_/g, " ")).toUpperCase()
                            }
                            forecast_row.push(dd);
                            if (data == 'sales') {
                                let reciept = {
                                    key: 'receipts',
                                    value: 'RECEIPTS'
                                }
                                forecast_row.push(reciept);
                            }
                        })

                        let wos = {
                            key: 'wos',
                            value: 'Week Of Supply'
                        }
                        forecast_row.push(wos);
                    }
                    if (WI_sum.length == 0) {
                        sum_data = [{
                            unit_sales: null,
                            sales: null,
                            receipts: null,
                            on_hand: null
                        }];
                    }

                    //adding for dotted graph
                    sum_data[0].graph_key = 'actual';

                    tbl.push({
                        [d.week_id]: sum_data
                    });

                    if (counter == WI.length) {

                        resolve(tbl);
                    }
                    counter++;

                }).catch(err => {

                    let msg = `${process.env.SERVER_VERSION} - table actual value error : ${err.message}`;
                    logger.error(msg);
                    return reject(msg);
                });
            }
        })

        sumKP.then(async (tbl) => {

            forecast_col = await WI;
            let table_val = await tbl;

            forecast_col = forecast_col.sort((a, b) => (a.week_id > b.week_id) ? 1 : ((b.week_id > a.week_id) ? -1 : 0));

            table_val = table_val.sort((a, b) => {

                const a_key = Object.keys(a);
                const a_value = a[a_key];
                const b_key = Object.keys(b);
                const b_value = b[b_key];
                if (a_key == b_key) return 0;
                return a_key > b_key ? 1 : -1;
            });

            let prev_rec_week_id = '';

            for (let index = 0; index < forecast_col.length; index++) {
                const WeekID = forecast_col[index].week_id;

                let unit_sales = table_val[index][WeekID][0].unit_sales;

                if (unit_sales == null || unit_sales == 'null') {
                    table_val[index][WeekID][0].unit_sales = 0;
                }

                let sales = table_val[index][WeekID][0].sales;
                if (sales == null || sales == 'null') {
                    table_val[index][WeekID][0].sales = 0;
                }

                let OH = table_val[index][WeekID][0].on_hand;
                if (OH == null || OH == 'null') {
                    table_val[index][WeekID][0].on_hand = 0;
                }

                let onHand = parseFloat(table_val[index][WeekID][0].on_hand);
                onHand = isNaN(onHand) ? 0 : onHand;
                let unitSale = parseFloat(table_val[index][WeekID][0].unit_sales);
                unitSale = isNaN(unitSale) ? 0 : unitSale;

                //reciept new formula
                if (index == 0) {
                    prev_rec_week_id = WeekID;
                    table_val[index][WeekID][0].receipts = onHand + unitSale;
                } else {
                    let prev_rec_index = index - 1;
                    let prev_onHand = parseFloat(table_val[prev_rec_index][prev_rec_week_id][0].on_hand);
                    if (onHand == 0 && unitSale == 0) {
                        table_val[index][WeekID][0].receipts = 0;
                    } else {
                        table_val[index][WeekID][0].receipts = (onHand + unitSale) - prev_onHand;
                    }

                    prev_rec_week_id = WeekID;
                }

                var oh = 0;
                var unit_sale = 0;
                let bal = 0;

                let interval = 0;
                let zero_count = 0;
                let minus_count = 1;
                var prev = 0;
                var wos = 0;

                if (unitSale > onHand) {
                    wos = onHand / unitSale;
                    table_val[index][WeekID][0].wos = wos.toFixed(1);
                } else {
                    for (let [i, k] of table_val.entries()) {

                        let key = Object.keys(k);
                        let key_week_id = key[0];

                        unit_sale = parseFloat(k[key_week_id][0].unit_sales);
                        unit_sale = isNaN(unit_sale) ? 0 : unit_sale;
                        // oh = k[key_week_id][0].OH;

                        if (key_week_id >= WeekID) {
                            if (interval == 0 && key_week_id == WeekID) {
                                oh = parseFloat(k[key_week_id][0].on_hand);
                                oh = isNaN(oh) ? 0 : oh;
                                if (oh == 0) {
                                    bal = 0;
                                } else {
                                    bal = oh - unit_sale;
                                }
                                prev = bal;
                                interval++;
                            } else {
                                prev = bal;
                                bal = (unit_sale == 0) ? 0 : bal - unit_sale;
                            }

                            if (bal <= 0) {
                                zero_count++;
                                if (zero_count == 1) {
                                    if (bal == 0) {

                                        if (oh == 0) {
                                            wos = 0;
                                        } else {
                                            wos = minus_count;
                                        }
                                        table_val[index][WeekID][0].wos = wos;
                                    } else {
                                        var a = minus_count - 1;
                                        var b = prev / unit_sale;
                                        wos = a + b;
                                        table_val[index][WeekID][0].wos = wos.toFixed(1);
                                    }
                                }

                            } else {

                                /**:-To be continue -:**/
                                table_val[index][WeekID][0].wos = minus_count;
                                minus_count++;
                            }

                            console.log(WeekID, '*********** index: ', i, key_week_id, 'oh:', oh, 'unit_sale:', unit_sale, 'bal:', bal);

                        }

                    }
                }

                console.log(WeekID, 'Actual-@@@@@@@@@@@@-Actual', table_val[index][WeekID]);
            }

            return resolve({
                forecastValue: table_val,
                forecastRow: forecast_row,
                forecastColumn: forecast_col
            });
        })
    } else {
        return resolve({
            forecastValue: tbl,
            forecastRow: forecast_row,
            forecastColumn: forecast_col
        });
    }
});

exports.tableAuto = async (req, org, WeekID) => new Promise(async (resolve, reject) => {


    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let data = [];

    var search_query = '';
    var replacement = {};

    if (req.body.class_id) {
        let class_id = req.body.class_id;
        if (typeof class_id == 'string') {
            search_query = `and oc.masking_id LIKE :class_id`;
            replacement.class_id = `%${class_id}%`;
        } else {
            search_query = ` and oc.masking_id in(:class_id)`;
            replacement.class_id = class_id;
        }
    }

    let location = req.body.location_id;
    if (location) {
        if (location != 'all') {
            let location_id = location;
            search_query = search_query.concat(` and td.location_id in(:location_id)`);
            replacement.location_id = location_id;
        }
    }

    var forecast_row = [];
    var forecast_col = [];
    var tbl = [];

    let WI = WeekID;


    if (WI.length > 0) {

        let sumKP = new Promise(async (resolve, reject) => {

            let counter = 1;

            for (let i = 0; i < WI.length; i++) {
                const d = WI[i];

                let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(on_hand) as on_hand FROM td_actuals as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}'  ${search_query}`;

                await sequelize.query(sql, {
                    replacements: replacement,
                    type: sequelize.QueryTypes.SELECT
                }).then(async WI_sum => {



                    if (i == 0) {
                        let keys = await WI_sum[0];
                        let forecast_rows = Object.keys(keys);
                        forecast_rows.map((data, i) => {
                            let dd = {
                                key: data,
                                value: (data.replace(/_/g, " ")).toUpperCase()
                            }
                            forecast_row.push(dd);
                            if (data == 'sales') {
                                let reciept = {
                                    key: 'receipts',
                                    value: 'RECEIPTS'
                                }
                                forecast_row.push(reciept);
                            }
                        })

                        let wos = {
                            key: 'wos',
                            value: 'Week Of Supply'
                        }
                        forecast_row.push(wos);
                    }

                    if (WI_sum.length > 0) {
                        //added for dotted graph
                        WI_sum[0].graph_key = 'actual';

                        if (WI_sum[0].unit_sales == null && WI_sum[0].sales == null && WI_sum[0].receipts == null && WI_sum[0].on_hand == null) {
                            let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(on_hand) as on_hand FROM td_forecasts as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' and week_of_creation=(select max(week_of_creation) from td_forecasts WHERE week_id='${d.week_id}') ${search_query}`;

                            await sequelize.query(sql, {
                                replacements: replacement,
                                type: sequelize.QueryTypes.SELECT
                            }).then(async WI_sum2 => {
                                let wi_sum2 = await WI_sum2;
                                wi_sum2[0]['color'] = '#c6f5f9';
                                WI_sum = wi_sum2;
                                //added for dotted graph
                                WI_sum[0].graph_key = 'auto';
                            });

                        }



                        tbl.push({
                            [d.week_id]: await WI_sum
                        })
                    } else {

                        tbl.push({
                            [d.week_id]: [{
                                unit_sales: null,
                                sales: null,
                                receipts: null,
                                on_hand: null,
                                color: null,
                                graph_key: 'actual'
                            }]
                        });

                    }

                    if (counter == WI.length) {
                        return resolve(tbl);
                    }
                    counter++;
                }).catch(err => {

                    let msg = `${process.env.SERVER_VERSION} - table auto value error : ${err.message}`;
                    logger.error(msg);
                    return reject(msg);

                });
            }
        })

        sumKP.then(async (tbl) => {

            forecast_col = WeekID;

            let table_val = tbl;

            forecast_col = forecast_col.sort((a, b) => (a.week_id > b.week_id) ? 1 : ((b.week_id > a.week_id) ? -1 : 0));
            table_val = table_val.sort((a, b) => {

                const a_key = Object.keys(a);
                const a_value = a[a_key];
                const b_key = Object.keys(b);
                const b_value = b[b_key];


                if (a_key == b_key) return 0;
                return a_key > b_key ? 1 : -1;
            });

            let prev_rec_week_id = '';

            for (let index = 0; index < forecast_col.length; index++) {
                const WeekID = forecast_col[index].week_id;

                let unit_sales = table_val[index][WeekID][0].unit_sales;
                if (unit_sales == null || unit_sales == 'null') {
                    table_val[index][WeekID][0].unit_sales = 0;
                }

                let sales = table_val[index][WeekID][0].sales;
                if (sales == null || sales == 'null') {
                    table_val[index][WeekID][0].sales = 0;
                }

                let OH = table_val[index][WeekID][0].on_hand;
                if (OH == null || OH == 'null') {
                    table_val[index][WeekID][0].on_hand = 0;
                }
                // table_val[index][WeekID][0].wos = 0;


                let onHand = parseFloat(table_val[index][WeekID][0].on_hand);
                onHand = isNaN(onHand) ? 0 : onHand;
                let unitSale = parseFloat(table_val[index][WeekID][0].unit_sales);
                unitSale = isNaN(unitSale) ? 0 : unitSale;


                //reciept new formula
                if (index == 0) {
                    prev_rec_week_id = WeekID;
                    table_val[index][WeekID][0].receipts = onHand + unitSale;
                } else {
                    let prev_rec_index = index - 1;
                    let prev_onHand = parseFloat(table_val[prev_rec_index][prev_rec_week_id][0].on_hand);
                    if (onHand == 0 && unitSale == 0) {
                        table_val[index][WeekID][0].receipts = 0;
                    } else {
                        table_val[index][WeekID][0].receipts = (onHand + unitSale) - prev_onHand;
                    }
                    prev_rec_week_id = WeekID;
                }



                var oh = 0;
                var unit_sale = 0;
                let bal = 0;

                let interval = 0;
                let zero_count = 0;
                let minus_count = 1;
                var prev = 0;
                var wos = 0;


                if (unitSale > onHand) {
                    wos = onHand / unitSale;
                    table_val[index][WeekID][0].wos = wos.toFixed(1);
                } else {
                    for (let [i, k] of table_val.entries()) {

                        let key = Object.keys(k);
                        let key_week_id = key[0];

                        unit_sale = parseFloat(k[key_week_id][0].unit_sales);
                        unit_sale = isNaN(unit_sale) ? 0 : unit_sale;

                        // oh = k[key_week_id][0].OH;

                        if (key_week_id >= WeekID) {
                            if (interval == 0 && key_week_id == WeekID) {
                                oh = parseFloat(k[key_week_id][0].on_hand);
                                oh = isNaN(oh) ? 0 : oh;

                                if (oh == 0) {
                                    bal = 0;
                                } else {
                                    bal = oh - unit_sale;
                                }
                                prev = bal;
                                interval++;
                            } else {
                                prev = bal;
                                // bal = bal - unit_sale;
                                bal = (unit_sale == 0) ? 0 : bal - unit_sale;
                            }



                            if (bal <= 0) {
                                zero_count++;
                                if (zero_count == 1) {

                                    if (bal == 0) {
                                        if (oh == 0) {
                                            wos = 0;
                                        } else {
                                            wos = minus_count;
                                        }


                                        table_val[index][WeekID][0].wos = wos;
                                    } else {

                                        var a = minus_count - 1;
                                        var b = prev / unit_sale;
                                        wos = a + b;
                                        table_val[index][WeekID][0].wos = wos.toFixed(1);
                                    }
                                }

                            } else {

                                /**:-To be countinue -:**/
                                table_val[index][WeekID][0].wos = minus_count;
                                minus_count++;
                            }
                            console.log(WeekID, '*********** index: ', i, key[0], 'oh', oh, 'unit_sale', unit_sale, 'bal', bal);
                        }
                    }
                }

                console.log(WeekID, 'Auto-@@@@@@@@@@@@-Auto', table_val[index][WeekID]);
            }

            return resolve({
                forecastValue: table_val,
                forecastRow: forecast_row,
                forecastColumn: forecast_col
            });
        })
    } else {
        return resolve({
            forecastValue: tbl,
            forecastRow: forecast_row,
            forecastColumn: forecast_col
        });
    }
});

exports.forecastTableGraph = async (req, org, WeekID) => new Promise(async (resolve, reject) => {


    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let data = [];

    var search_query = '';
    var replacement = {};

    if (req.body.class_id) {
        let class_id = req.body.class_id;
        if (typeof class_id == 'string') {
            search_query = `and oc.masking_id LIKE :class_id`;
            replacement.class_id = `%${class_id}%`;
        } else {
            search_query = ` and oc.masking_id in(:class_id)`;
            replacement.class_id = class_id;
        }
    }

    let location = req.body.location_id;
    if (location) {
        if (location != 'all') {
            let location_id = location;
            search_query = search_query.concat(` and td.location_id in(:location_id)`);
            replacement.location_id = location_id;
        }
    }


    var forecast_col = [];
    var tbl = [];

    let WI = WeekID;


    if (WI.length > 0) {

        let sumKP = new Promise(async (resolve, reject) => {

            let counter = 1;

            for (let i = 0; i < WI.length; i++) {
                const d = WI[i];

                let sql = `SELECT  sum(unit_sales * auv) as sales FROM td_actuals as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}'  ${search_query}`;

                await sequelize.query(sql, {
                    replacements: replacement,
                    type: sequelize.QueryTypes.SELECT
                }).then(async WI_sum => {

                    if (WI_sum.length > 0) {
                        //added for dotted graph
                        WI_sum[0].graph_key = 'actual';

                        if (WI_sum[0].unit_sales == null && WI_sum[0].sales == null && WI_sum[0].receipts == null && WI_sum[0].on_hand == null) {
                            let sql = `SELECT  sum(unit_sales * auv) as sales FROM td_forecasts as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' and week_of_creation=(select max(week_of_creation) from td_forecasts WHERE week_id='${d.week_id}') ${search_query}`;

                            await sequelize.query(sql, {
                                replacements: replacement,
                                type: sequelize.QueryTypes.SELECT
                            }).then(async WI_sum2 => {
                                let wi_sum2 = await WI_sum2;

                                WI_sum = wi_sum2;
                                //added for dotted graph
                                WI_sum[0].graph_key = 'auto';
                            });

                        }



                        tbl.push({
                            [d.week_id]: await WI_sum
                        })
                    } else {

                        tbl.push({
                            [d.week_id]: [{
                                sales: null,
                                graph_key: 'actual'
                            }]
                        });

                    }

                    if (counter == WI.length) {
                        return resolve(tbl);
                    }
                    counter++;
                }).catch(err => {

                    let msg = `${process.env.SERVER_VERSION} - table auto value error : ${err.message}`;
                    logger.error(msg);
                    return reject(msg);

                });
            }
        })

        sumKP.then(async (tbl) => {

            forecast_col = WeekID;

            let table_val = tbl;

            forecast_col = forecast_col.sort((a, b) => (a.week_id > b.week_id) ? 1 : ((b.week_id > a.week_id) ? -1 : 0));
            table_val = table_val.sort((a, b) => {

                const a_key = Object.keys(a);
                const a_value = a[a_key];
                const b_key = Object.keys(b);
                const b_value = b[b_key];


                if (a_key == b_key) return 0;
                return a_key > b_key ? 1 : -1;
            });
            return resolve({
                forecastValue: table_val,
                forecastColumn: forecast_col
            });
        })
    } else {
        return resolve({
            forecastValue: tbl,
            forecastColumn: forecast_col
        });
    }
});

exports.countWeek = async (req, org) => new Promise(async (resolve, reject) => {
    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let start_quarter = req.body.start_quarter;
    let end_quarter = req.body.end_quarter;

    let startQuarter = '';
    let endQuarter = '';
    let WeekCount = 0;

    if (start_quarter) {
        let start_week = (start_quarter).split("_");
        let start_qrt = start_week[0];
        let start_year = start_week[1];

        let sql_fs = `SELECT FormatedDate FROM fiscal_cals WHERE Year = '${start_year}' AND Quarter LIKE '${start_qrt}' order by FormatedDate asc limit 1`;

        await db.sequelize.query(sql_fs, {
            type: sequelize.QueryTypes.SELECT
        }).then(async startQtr => {
            if (startQtr.length > 0) {
                startQuarter = await startQtr[0].FormatedDate;
            }

        }).catch(err => {
            console.log(`start_quarter error : ${err.message}`);
        });
    }

    if (end_quarter) {
        let end_weak = (end_quarter).split("_");
        let end_qrt = end_weak[0];
        let end_year = end_weak[1];

        let sql_fs = `SELECT FormatedDate FROM fiscal_cals WHERE Year = '${end_year}' AND Quarter LIKE '${end_qrt}' order by FormatedDate desc limit 1`;

        await db.sequelize.query(sql_fs, {
            type: sequelize.QueryTypes.SELECT
        }).then(async endQtr => {
            if (endQtr.length > 0) {
                endQuarter = endQtr[0].FormatedDate;
            }

        }).catch(err => {
            let msg = `${process.env.SERVER_VERSION} - count week value error : ${err.message}`;
            logger.error(msg);
            return reject(msg);
        });
    }

    if (startQuarter && endQuarter) {

        let sql_fs = `SELECT DISTINCT Year, WeekID as week_id,DATE_FORMAT(Date,'%c/%e') as Date,FormatedDate   FROM fiscal_cals WHERE FormatedDate >='${startQuarter}' and FormatedDate <= '${endQuarter}' and DayOfWeek ="Sunday" order by WeekID desc`;

        await db.sequelize.query(sql_fs, {
            type: sequelize.QueryTypes.SELECT
        }).then(async WeekIDCount => {
            WeekCount = await WeekIDCount;
            return resolve(WeekCount)
        }).catch(err => {
            let msg = `${process.env.SERVER_VERSION} - count  week fiscal_cals value error : ${err.message}`;
            logger.error(msg);
            return reject(msg);
        });
    }
});

exports.latestWeekID = async () => new Promise(async (resolve, reject) => {
    let week_id = [];
    let cur_date = date.format(new Date(), 'YYYY-M-D');

    let sql_fs = `SELECT DISTINCT Year, WeekID as week_id,DATE_FORMAT(Date,'%c/%e') as Date,FormatedDate FROM fiscal_cals where WeekID <= (SELECT WeekID FROM fiscal_cals where Date='${cur_date}' limit 1) and DayOfWeek ="Sunday" order by WeekID DESC limit 13`;

    await db.sequelize.query(sql_fs, {
        type: sequelize.QueryTypes.SELECT
    }).then(async WeekID => {
        if (WeekID.length > 0) {
            week_id = await WeekID;
        }
        return resolve(week_id)
    }).catch(err => {
        let msg = `${process.env.SERVER_VERSION} - last week id value error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });

});

exports.clasIdForH2Productlist = async (sequelize, product_id) => new Promise(async (resolve, reject) => {
    const sql = `SELECT distinct ocd.class_id as class_id FROM org_class_details as ocd join org_metas as om on ocd.local_meta_id=om.id WHERE meta_type='h2' AND ocd.meta_id in(:product_id)`;

    await sequelize.query(sql, {
        replacements: {
            product_id: product_id
        },
        type: sequelize.QueryTypes.SELECT
    }).then(async (product_id) => {
        let prd = [];
        if (product_id.length > 0) {
            for (const item of product_id) {
                prd.push(item.class_id);
            }
        }
        return resolve(prd);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} - clasIdForH2Product list error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
})

exports.clasIdForH3SubTypeProductList = async (sequelize, product_id, sub_type_id) => new Promise(async (resolve, reject) => {
    const sql = `SELECT distinct ocd.class_id as class_id FROM org_class_details as ocd join org_metas as om on ocd.local_meta_id=om.id join org_class_details as ocd1 on ocd.class_id=ocd1.class_id WHERE ocd.meta_type='h3' and ocd1.meta_type='h2' and ocd1.meta_id in(:product_id) and ocd.meta_id in(:sub_type_id)`;

    await sequelize.query(sql, {
        replacements: {
            product_id: product_id,
            sub_type_id: sub_type_id
        },
        type: sequelize.QueryTypes.SELECT
    }).then(async (product_id) => {
        let data = await product_id;
        let prd = [];
        if (data.length > 0) {
            for (const item of data) {
                prd.push(item.class_id);
            }

        }
        return resolve(prd);

    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  clasIdForH3SubTypeProductList list error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.tdOrgClass = async (orgClass, classId) => new Promise(async (resolve, reject) => {
    let class_id = 0;
    await orgClass.findOne({
        where: {
            masking_id: classId
        }
    }).then(async (result) => {
        if (result) {
            class_id = await result.id
        }
        return resolve(class_id);

    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  tdOrgClass id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg)
    });
});

exports.tdOrganizationLocation = async (organizationLocation, locationId) => new Promise(async (resolve, reject) => {
    let location_id = 0;
    await organizationLocation.findOne({
        where: {
            masking_id: locationId
        },
        raw: true
    }).then(async (result) => {
        if (result) {
            location_id = await result.id
        }
        return resolve(location_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  tdOrganizationLocation id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.tdFiscalCals = async (WeekID) => new Promise(async (resolve, reject) => {
    var fiscalCals = [];
    await db.sequelize.query(`SELECT WeekID,Quarter,Year from fiscal_cals where WeekID =:WeekID limit 1`, {
        replacements: {
            WeekID: WeekID.toString()
        },
        type: db.sequelize.QueryTypes.SELECT
    }).then(async fiscal_cals => {
        fiscalCals = await fiscal_cals;
        return resolve(fiscalCals)

    }).catch(err => {
        let msg = `${process.env.SERVER_VERSION} -  tdFiscalCals data filter error : ${err.message}`;
        logger.error(msg);
        return reject(msg);

    });
});

exports.buFiscalCals = async (WeekID) => new Promise(async (resolve, reject) => {
    var fiscalCals = [];
    await db.sequelize.query(`SELECT WeekID,Quarter,Year from fiscal_cals where WeekID =:WeekID LIMIT 1`, {
        replacements: {
            WeekID: WeekID
        },
        type: db.sequelize.QueryTypes.SELECT
    }).then(async fiscal_cals => {
        fiscalCals = await fiscal_cals;
        return resolve(fiscalCals)

    }).catch(err => {
        let msg = `${process.env.SERVER_VERSION} -  buFiscalCals data filter error : ${err.message}`;
        logger.error(msg);
        return reject(msg);

    });
});

exports.buOrgProduct = async (orgProduct, ItemId) => new Promise(async (resolve, reject) => {
    var item_id = 0;
    await orgProduct.findOne({
        where: {
            masking_id: ItemId
        },
        raw: true
    }).then(async (result) => {
        let data = await result;
        if (data) {
            item_id = data.id;
        }
        return resolve(item_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  buOrgProduct data filter error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.buOrgDistributor = async (orgDistributor, distributorId) => new Promise(async (resolve, reject) => {
    var distributor_id = 0;
    await orgDistributor.findOne({
        where: {
            masking_id: distributorId
        },
        raw: true
    }).then(async (result) => {
        let data = await result;
        if (data) {
            distributor_id = data.id;
        }
        return resolve(distributor_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  distributor id find : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.buOrganizationLocation = async (organizationLocation, locationId) => new Promise(async (resolve, reject) => {
    let location_id = 0;
    await organizationLocation.findOne({
        where: {
            masking_id: locationId
        },
        raw: true
    }).then(async (result) => {
        let data = await result;
        if (data) {
            location_id = data.id
        }
        return resolve(location_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  buOrganizationLocation id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.productDistributor = async (orgDistributor, distributorId) => new Promise(async (resolve, reject) => {
    let distributor_id = 0;
    await orgDistributor.findOne({
        where: {
            masking_id: distributorId
        },
        raw: true
    }).then(async (result) => {
        let data = await result;
        if (data) {
            distributor_id = data.id
        }
        return resolve(distributor_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  productDistributor id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.productClass = async (orgClass, classId) => new Promise(async (resolve, reject) => {
    let class_id = 0;
    await orgClass.findOne({
        where: {
            masking_id: classId
        },
        raw: true
    }).then(async (result) => {
        let data = await result;
        if (data) {
            class_id = data.id
        }
        return resolve(class_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  productClass id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.productBrand = async (orgBrand, brandId) => new Promise(async (resolve, reject) => {
    let brand_id = null;
    await orgBrand.findOne({
        where: {
            brand_name: brandId
        },
        raw: true
    }).then(async (result) => {

        console.log('result', result);
        let data = await result;
        if (data) {
            brand_id = data.id
        }
        return resolve(brand_id);
    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  productBrand id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.latestTdActualWeek = async (sequelize) => new Promise(async (resolve, reject) => {
    let maxWeek = 0;
    const sql = `SELECT max(week_of_creation) as max_week_id FROM td_forecasts`
    await sequelize.query(sql, {
        //replacements: replacement,
        type: sequelize.QueryTypes.SELECT
    }).then(async (result) => {
        let max_week = await result;
        if (max_week[0].max_week_id) {
            let sql2 = `SELECT WeekID FROM fiscal_cals WHERE WeekID < '${max_week[0].max_week_id}' order by WeekID desc limit 1`;
            await db.sequelize.query(sql2, {
                //replacements: replacement,
                type: sequelize.QueryTypes.SELECT
            }).then(async (WeekID) => {
                let data = await WeekID;
                if (data) {
                    maxWeek = data[0].WeekID
                }
                return resolve(maxWeek);
            }).catch((err) => {
                let msg = `${process.env.SERVER_VERSION} -  fiscal_cals  WeekID find error : ${err.message}`;
                logger.error(msg);
                return reject(msg);

            })
        } else {
            return resolve(maxWeek);
        }

    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  td_forecasts  max_week_id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);

    });
});

exports.latestBuActualWeek = async (sequelize) => new Promise(async (resolve, reject) => {
    let maxWeek = 0;
    const sql = `SELECT max(week_of_creation) as max_week_id FROM bu_forecasts`
    await sequelize.query(sql, {
        //replacements: replacement,
        type: sequelize.QueryTypes.SELECT
    }).then(async (result) => {
        let max_week = await result;
        if (max_week[0].max_week_id) {
            let sql2 = `SELECT WeekID FROM fiscal_cals WHERE WeekID < '${max_week[0].max_week_id}' order by WeekID desc limit 1`;

            await db.sequelize.query(sql2, {
                //replacements: replacement,
                type: sequelize.QueryTypes.SELECT
            }).then(async (WeekID) => {
                let data = await WeekID;
                if (data) {
                    maxWeek = data[0].WeekID
                }
                return resolve(maxWeek);
            }).catch((err) => {
                let msg = `${process.env.SERVER_VERSION} -  fiscal_cals  WeekID find error : ${err.message}`;
                logger.error(msg);
                return reject(msg);

            })
        } else {
            return resolve(maxWeek);
        }

    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  td_forecasts  max_week_id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);

    });
});

exports.fcstGrowthItemId = async (sequelize, item_id) => new Promise(async (resolve, reject) => {
    let maxWeek = 0;
    let latest_BuActual_Week = await this.latestBuActualWeek(sequelize);
    const sql = `SELECT unit_sales FROM bu_forecasts WHERE week_of_creation = (select max(week_of_creation) from bu_forecasts) and item_id=${item_id} order by week_id asc limit 2`
    await sequelize.query(sql, {
        //replacements: replacement,
        type: sequelize.QueryTypes.SELECT
    }).then(async (result) => {
        let max_week = await result;
        if (max_week.length == 2) {
            let a = result[0].unit_sales;
            let b = result[1].unit_sales;
            maxWeek = ((b / a) - 1) * 100;
            return resolve(maxWeek);
        } else {
            return resolve(maxWeek);
        }

    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  fcstGrowthItemId  max_week_id find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);

    });
});

exports.reorderWOS = async (sequelize, on_hand, week_of_creation, item_id) => new Promise(async (resolve, reject) => {
    let maxWeek = 0;

    const sql = `SELECT unit_sales FROM bu_forecasts WHERE week_of_creation='${week_of_creation}' and item_id='${item_id}' ORDER by week_id`
    await sequelize.query(sql, {
        //replacements: replacement,
        type: sequelize.QueryTypes.SELECT
    }).then(async (result) => {
        let max_week = await result;

        let oh = on_hand;
        let zero_count = 0;
        let minus_count = 1;
        var prev = 0;
        var bal = 0;
        var wos = 0;
        var unit_sale = 0;
        var interval = 0;
        if (max_week.length > 0) {
            if (on_hand == 0) {
                return resolve(0);
            } else {
                for (const iterator of max_week) {
                    unit_sale = iterator.unit_sales;
                    if (interval == 0) {
                        bal = oh - unit_sale;
                        prev = bal;
                        interval++;
                    } else {
                        prev = bal;
                        bal = bal - unit_sale;
                    }

                    if (bal <= 0) {
                        zero_count++;
                        if (zero_count == 1) {
                            if (bal == 0) {
                                wos = minus_count;
                                if (unit_sale) {
                                    wos = wos;
                                    return resolve(wos);
                                } else {
                                    wos = 0;
                                    return resolve(wos);
                                }
                            } else {
                                var a = minus_count - 1;
                                var b = prev / unit_sale;
                                wos = a + b;
                                wos = wos.toFixed(1);
                                return resolve(wos);
                            }
                        }
                    } else {
                        /**:-To be countinue -:**/
                        wos = minus_count;
                        minus_count++;
                    }
                }
                //need to verify
                return resolve(minus_count);
            }
        } else {
            return resolve(maxWeek);
        }

    }).catch((err) => {
        let msg = `${process.env.SERVER_VERSION} -  reorderWOS  bu_forecasts wos find error : ${err.message}`;
        logger.error(msg);
        return reject(msg);

    });
});