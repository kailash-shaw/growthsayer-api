const db = require("../models");
const orgConnection = require("../models/org_models");

const date = require('date-and-time');


const {
    latestTdActualWeek,
    latestBuActualWeek
} = require('./forecast.helper');


const logger = require("../helpers/logging");


exports.last_week_wos = async (org) => new Promise(async (resolve, reject) => {

    const {
        sequelize
    } = orgConnection(`${org.db_name}`);
    let week_id = await latestTdActualWeek(sequelize);

    const sql = `SELECT (sum(on_hand) / sum(unit_sales)) as last_week_wos FROM td_actuals WHERE week_id='${week_id}'`;
    await sequelize.query(sql, {
        type: sequelize.QueryTypes.SELECT
    }).then(async wos => {
        let data = await wos;
        return resolve(data);
    }).catch(err => {
        let msg = `last_week_sales error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.forecast_wos = async (org) => new Promise(async (resolve, reject) => {

    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let week_id = await latestTdActualWeek(sequelize);
    const sql = `SELECT week_id, sum(on_hand) as on_hand, sum(unit_sales) as unit_sales FROM td_forecasts WHERE week_of_creation ='${week_id}' and week_id='${week_id}' group by week_id`;
    await sequelize.query(sql, {
        type: sequelize.QueryTypes.SELECT
    }).then(async fs_wos => {
        let data = await fs_wos;

        console.log('datadatadata', data);


        let wos_val = 0;
        var oh = 0;
        var unit_sale = 0;
        let bal = 0;

        let interval = 0;
        let zero_count = 0;
        let minus_count = 1;
        var prev = 0;
        var wos = 0;

        for (let index = 0; index < data.length; index++) {

            const element = data[index];

            if (index == 0) {
                unit_sale = element.unit_sales;
            }
            if (interval == 0) {
                oh = element.on_hand;
                bal = oh - unit_sale;
                prev = bal;

                //console.log('if i zeo ', oh, unit_sale, wos)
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
                        // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                        if (unit_sale) {
                            wos_val = wos;
                        } else {
                            wos_val = 0;
                        }
                    } else {

                        var a = minus_count - 1;
                        var b = prev / unit_sale;
                        wos = a + b;
                        wos_val = wos.toFixed(1);
                    }
                }

            } else {

                /**:-To be countinue -:**/
                wos_val = minus_count;
                minus_count++;
            }
        }

        return resolve(wos_val);
    }).catch(err => {
        let msg = `forecast_wos error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});

exports.last_week_sales = async (org) => new Promise(async (resolve, reject) => {

    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let week_id = await latestTdActualWeek(sequelize);

    const sql = `SELECT sum(auv*unit_sales) as sales,sum(unit_sales) as unit_sales, (sum((auv-auc)*on_hand)/sum(on_hand*auv))*100 as gm,
(sum(auv * unit_sales) / sum(unit_sales)) as auv FROM td_actuals where week_id = '${week_id}'
`;

    console.log('sqlsql', sql);


    await sequelize.query(sql, {
        type: sequelize.QueryTypes.SELECT
    }).then(async last_week => {
        let data = await last_week;
        return resolve(data);
    }).catch(err => {

        let msg = `last_week_sales error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
});


exports.forecast_sales = async (org) => new Promise(async (resolve, reject) => {

    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let week_id = await latestTdActualWeek(sequelize);
    const sql = `SELECT sum(auv * unit_sales) as sales, sum(unit_sales) as unit_sales, (sum((auv - auc) * on_hand) / sum(on_hand * auv)) * 100 as gm, (sum(auv * unit_sales)/sum(unit_sales)) as auv FROM td_forecasts where week_of_creation = '${week_id}' and week_id='${week_id}'`;
    await sequelize.query(sql, {
        type: sequelize.QueryTypes.SELECT
    }).then(async forecast_sales => {
        let data = await forecast_sales;
        return resolve(data);
    }).catch(err => {
        let msg = `forecast_sales error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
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
        search_query = `and oc.masking_id LIKE :class_id`;
        replacement.class_id = `%CLS${class_id}%`;
    }

    var forecast_row = [];
    var forecast_col = [];
    var tbl = [];

    /*  let cur_date = date.format(new Date(), 'YYYY-M-D')
    let sql_fs = `SELECT DISTINCT WeekID as week_id FROM fiscal_cals where WeekID <= (SELECT WeekID FROM fiscal_cals where Date='${cur_date}' limit 1) order by WeekID DESC limit 13`;

    //let sql = `SELECT distinct week_id FROM td_actuals order by week_id desc limit 13`;

   await db.sequelize.query(sql_fs, {
         type: sequelize.QueryTypes.SELECT
     }).then(async WI => {*/

    let WI = WeekID;
    //console.log('-----------', WI)

    if (WI.length > 0) {

        let sumKP = new Promise(async (resolve, reject) => {

            let counter = 1;

            for (let i = 0; i < WI.length; i++) {
                const d = WI[i];

                let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(target_oh - on_hand) as receipts, sum(on_hand) as on_hand FROM td_actuals as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' ${search_query}`;

                //console.log(sql, d.week_id, search_query);
                await sequelize.query(sql, {
                    replacements: replacement,
                    type: sequelize.QueryTypes.SELECT
                }).then(async WI_sum => {

                    // console.log('WI_sum', WI_sum)

                    if (i == 0) {
                        let keys = await WI_sum[0];
                        let forecast_rows = Object.keys(keys);
                        forecast_rows.map((data, i) => {
                            let dd = {
                                key: data,
                                value: (data.replace(/_/g, " ")).toUpperCase()
                            }
                            forecast_row.push(dd);
                        })

                        let wos = {
                            key: 'wos',
                            value: 'Week Of Supply'
                        }
                        forecast_row.push(wos);
                    }

                    if (WI_sum.length > 0) {


                        if (WI_sum[0].unit_sales == null && WI_sum[0].sales == null && WI_sum[0].receipts == null && WI_sum[0].on_hand == null) {
                            let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(target_oh - on_hand) as receipts, sum(on_hand) as on_hand FROM td_forecasts as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' ${search_query}`;

                            //console.log(sql, d.week_id, search_query);
                            await sequelize.query(sql, {
                                replacements: replacement,
                                type: sequelize.QueryTypes.SELECT
                            }).then(async WI_sum2 => {
                                let wi_sum2 = await WI_sum2;
                                wi_sum2[0]['color'] = '#c6f5f9';
                                // console.log('wi_sum2[0]wi_sum2[0]wi_sum2[0]', wi_sum2);
                                WI_sum = wi_sum2;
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
                                color: null
                            }]
                        });

                    }

                    if (counter == WI.length) {
                        return resolve(tbl);
                    }
                    counter++;
                    //console.log(d, tbl)
                }).catch(err => {
                    let msg = `forecast value error : ${err.message}`;
                    logger.error(msg);
                    return reject(msg);

                });
            }
        })

        sumKP.then(async (tbl) => {

            //console.log('999999999999999', tbl);

            /*  let col = [];
            WI.forEach(element => {
                col.push(`'${element.week_id}'`);
            });
         

            let sql = `SELECT WeekID, DATE_FORMAT(Date,'%c/%e') as Date FROM fiscal_cals WHERE WeekID IN (${col.toString()}) and DayOfWeek ="Sunday" ORDER BY WeekID DESC`;
            await db.sequelize.query(sql, {
                type: sequelize.QueryTypes.SELECT
            }).then(async forecastColumn => {*/
            forecast_col = WeekID;

            let table_val = tbl;

            /* let forecast_col_sort = forecast_col.sort((a, b) => (a.WeekID > b.WeekID) ? 1 : ((b.WeekID > a.WeekID) ? -1 : 0));

             table_val.sort((a, b) => {
                 const a_key = Object.keys(a);
                 const a_value = a[a_key];
                 const b_key = Object.keys(b);
                 const b_value = b[b_key];

                 if (a_value == b_value) return 0;
                 return a_value > b_value ? 1 : -1;
             });*/

            // console.log('forecast_col_sort', forecast_col_sort);
            // console.log('table_val', table_val);

            for (let index = 0; index < forecast_col.length; index++) {
                const WeekID = forecast_col[index].week_id;

                // console.log('element', WeekID, 'tbl[index]', table_val[index][WeekID][0]);

                let unit_sales = table_val[index][WeekID][0].unit_sales;
                if (unit_sales == null) {
                    table_val[index][WeekID][0].unit_sales = 0;
                }

                let sales = table_val[index][WeekID][0].sales;
                if (sales == null) {
                    table_val[index][WeekID][0].sales = 0;
                }

                let receipts = table_val[index][WeekID][0].receipts;
                if (receipts == null) {
                    table_val[index][WeekID][0].receipts = 0;
                }

                let OH = table_val[index][WeekID][0].on_hand;
                if (OH == null) {
                    table_val[index][WeekID][0].on_hand = 0;
                }
                // table_val[index][WeekID][0].wos = 0;


                var oh = 0;
                var unit_sale = 0;
                let bal = 0;

                let interval = 0;
                let zero_count = 0;
                let minus_count = 1;
                var prev = 0;
                var wos = 0;

                for (let [i, k] of table_val.entries()) {

                    let key = Object.keys(k);
                    let key_week_id = key[0];

                    unit_sale = k[key_week_id][0].unit_sales;
                    // oh = k[key_week_id][0].OH;

                    if (key_week_id >= WeekID) {
                        if (interval == 0 && key_week_id == WeekID) {

                            // console.log(key_week_id, ' k[key_week_id][0].OH', k[key_week_id][0].OH)
                            oh = k[key_week_id][0].on_hand;

                            bal = oh - unit_sale;
                            prev = bal;

                            //console.log('if i zeo ', oh, unit_sale, wos)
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
                                    // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                                    if (unit_sale) {
                                        table_val[index][WeekID][0].wos = wos;
                                    } else {
                                        table_val[index][WeekID][0].wos = 0;
                                    }
                                } else {

                                    var a = minus_count - 1;
                                    var b = prev / unit_sale;
                                    wos = a + b;

                                    // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                                    table_val[index][WeekID][0].wos = wos.toFixed(1);
                                    //
                                }
                            }

                        } else {

                            /**:-To be countinue -:**/
                            table_val[index][WeekID][0].wos = minus_count;
                            minus_count++;
                        }

                        // console.log(WeekID, '***********', i, key[0], oh, unit_sale, bal)
                        // console.log(WeekID, '*********** index: ', i, key[0], oh, unit_sale, bal);

                    }

                }
            }

            return resolve({
                forecastValue: table_val,
                forecastRow: forecast_row,
                forecastColumn: forecast_col
            });
            /*}).catch(err => {
                return reject(`forecastColumn error : ${err.message}`);
            });*/
        })
    } else {
        return resolve({
            forecastValue: tbl,
            forecastRow: forecast_row,
            forecastColumn: forecast_col
        });
    }

    /*}).catch(err => {
        return reject(`${err.message}`);

    });*/
});


exports.tableActual_bkp_21_11_2020 = async (req, org, WeekID) => new Promise(async (resolve, reject) => {

    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let data = [];

    var search_query = '';
    var replacement = {};

    if (req.body.class_id) {
        let class_id = req.body.class_id;
        search_query = `and oc.masking_id LIKE :class_id`;
        replacement.class_id = `%CLS${class_id}%`;
    }

    var forecast_row = [];
    var forecast_col = [];
    var tbl = [];

    let cur_date = date.format(new Date(), 'YYYY-M-D')
    let sql_fs = `SELECT DISTINCT WeekID as week_id FROM fiscal_cals where WeekID <= (SELECT WeekID FROM fiscal_cals where Date='${cur_date}' limit 1) order by WeekID DESC limit 13`

    let sql = `SELECT distinct week_id FROM td_actuals order by week_id desc limit 13`;

    await db.sequelize.query(sql_fs, {
        type: sequelize.QueryTypes.SELECT
    }).then(async WI => {
        //console.log('-----------', WI)

        if (WI.length > 0) {

            let sumKP = new Promise(async (resolve, reject) => {

                let counter = 1;

                for (let i = 0; i < WI.length; i++) {
                    const d = WI[i];

                    let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(target_oh - on_hand) as receipts, sum(on_hand) as on_hand FROM td_actuals as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' ${search_query}`;

                    //console.log(sql, d.week_id, search_query);
                    await sequelize.query(sql, {
                        replacements: replacement,
                        type: sequelize.QueryTypes.SELECT
                    }).then(async WI_sum => {

                        //console.log('WI_sum', WI_sum)

                        if (WI_sum.length > 0) {


                            if (i == 0) {
                                let keys = await WI_sum[0];
                                let forecast_rows = Object.keys(keys);
                                forecast_rows.map((data, i) => {
                                    let dd = {
                                        key: data,
                                        value: (data.replace(/_/g, " ")).toUpperCase()
                                    }
                                    forecast_row.push(dd);
                                })

                                let wos = {
                                    key: 'wos',
                                    value: 'Week Of Supply'
                                }
                                forecast_row.push(wos);
                            }
                            tbl.push({
                                [d.week_id]: await WI_sum
                            })
                        }

                        if (counter == WI.length) {
                            resolve(tbl);
                        }
                        counter++;
                        //console.log(d, tbl)
                    }).catch(err => {
                        return reject(`forecastValue error : ${err.message}`);
                    });
                }
            })

            sumKP.then(async (tbl) => {

                //console.log('999999999999999', tbl);

                let col = [];
                WI.forEach(element => {
                    col.push(`'${element.week_id}'`);
                });
                //console.log(col);

                let sql = `SELECT WeekID, DATE_FORMAT(Date,'%c/%e') as Date FROM fiscal_cals WHERE WeekID IN (${col.toString()}) and DayOfWeek ="Sunday" ORDER BY WeekID DESC`;
                await db.sequelize.query(sql, {
                    type: sequelize.QueryTypes.SELECT
                }).then(async forecastColumn => {
                    forecast_col = await forecastColumn;

                    let table_val = tbl;

                    let forecast_col_sort = forecast_col.sort((a, b) => (a.WeekID > b.WeekID) ? 1 : ((b.WeekID > a.WeekID) ? -1 : 0));

                    table_val.sort((a, b) => {
                        const a_key = Object.keys(a);
                        const a_value = a[a_key];
                        const b_key = Object.keys(b);
                        const b_value = b[b_key];

                        if (a_value == b_value) return 0;
                        return a_value > b_value ? 1 : -1;
                    });

                    //console.log('forecast_col_sort', forecast_col_sort);
                    //console.log('table_val', table_val);

                    for (let index = 0; index < forecast_col_sort.length; index++) {
                        const WeekID = forecast_col_sort[index].WeekID;
                        // console.log('element', WeekID, 'tbl[index]', table_val[index][WeekID][0]);

                        let unit_sales = table_val[index][WeekID][0].unit_sales;
                        if (unit_sales == null) {
                            table_val[index][WeekID][0].unit_sales = 0;
                        }

                        let sales = table_val[index][WeekID][0].sales;
                        if (sales == null) {
                            table_val[index][WeekID][0].sales = 0;
                        }

                        let receipts = table_val[index][WeekID][0].receipts;
                        if (receipts == null) {
                            table_val[index][WeekID][0].receipts = 0;
                        }

                        let OH = table_val[index][WeekID][0].on_hand;
                        if (OH == null) {
                            table_val[index][WeekID][0].on_hand = 0;
                        }
                        // table_val[index][WeekID][0].wos = 0;


                        var oh = 0;
                        var unit_sale = 0;
                        let bal = 0;

                        let interval = 0;
                        let zero_count = 0;
                        let minus_count = 1;
                        var prev = 0;
                        var wos = 0;

                        for (let [i, k] of table_val.entries()) {

                            let key = Object.keys(k);
                            let key_week_id = key[0];

                            unit_sale = k[key_week_id][0].unit_sales;
                            // oh = k[key_week_id][0].OH;

                            if (key_week_id >= WeekID) {
                                if (interval == 0 && key_week_id == WeekID) {

                                    // console.log(key_week_id, ' k[key_week_id][0].OH', k[key_week_id][0].OH)
                                    oh = k[key_week_id][0].on_hand;

                                    bal = oh - unit_sale;
                                    prev = bal;

                                    //console.log('if i zeo ', oh, unit_sale, wos)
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
                                            // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                                            if (unit_sale) {
                                                table_val[index][WeekID][0].wos = wos;
                                            } else {
                                                table_val[index][WeekID][0].wos = 0;
                                            }
                                        } else {

                                            var a = minus_count - 1;
                                            var b = prev / unit_sale;
                                            wos = a + b;

                                            // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                                            table_val[index][WeekID][0].wos = wos.toFixed(1);
                                            //
                                        }
                                    }

                                } else {

                                    /**:-To be countinue -:**/
                                    table_val[index][WeekID][0].wos = minus_count;
                                    minus_count++;
                                }

                                // console.log(WeekID, '***********', i, key[0], oh, unit_sale, bal)
                                //console.log(WeekID, '*********** index: ', i, key[0], oh, unit_sale, bal);

                            }

                        }
                    }

                    return resolve({
                        forecastValue: tbl,
                        forecastRow: forecast_row,
                        forecastColumn: forecast_col
                    });
                }).catch(err => {
                    reject(err.message);
                });
            })
        } else {
            return resolve({
                forecastValue: tbl,
                forecastRow: forecast_row,
                forecastColumn: forecast_col
            });
        }

    }).catch(err => {
        reject(err.message);
    });
    // };
});



exports.tableAuto_bkp_21_11_2020 = async (req, org, WeekID) => new Promise(async (resolve, reject) => {


    const {
        sequelize
    } = orgConnection(`${org.db_name}`);

    let data = [];

    var search_query = '';
    var replacement = {};

    if (req.body.class_id) {
        let class_id = req.body.class_id;
        search_query = `and oc.masking_id LIKE :class_id`;
        replacement.class_id = `%CLS${class_id}%`;
    }

    var forecast_row = [];
    var forecast_col = [];
    var tbl = [];

    let cur_date = date.format(new Date(), 'YYYY-M-D')
    let sql_fs = `SELECT DISTINCT WeekID as week_id FROM fiscal_cals where WeekID <= (SELECT WeekID FROM fiscal_cals where Date='${cur_date}' limit 1) order by WeekID DESC limit 13`;

    //let sql = `SELECT distinct week_id FROM td_actuals order by week_id desc limit 13`;

    await db.sequelize.query(sql_fs, {
        type: sequelize.QueryTypes.SELECT
    }).then(async WI => {
        //console.log('-----------', WI)

        if (WI.length > 0) {

            let sumKP = new Promise(async (resolve, reject) => {

                let counter = 1;

                for (let i = 0; i < WI.length; i++) {
                    const d = WI[i];

                    let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(target_oh - on_hand) as receipts, sum(on_hand) as on_hand FROM td_actuals as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' ${search_query}`;

                    //console.log(sql, d.week_id, search_query);
                    await sequelize.query(sql, {
                        replacements: replacement,
                        type: sequelize.QueryTypes.SELECT
                    }).then(async WI_sum => {

                        // console.log('WI_sum', WI_sum)

                        if (WI_sum.length > 0) {
                            if (i == 0) {
                                let keys = await WI_sum[0];
                                let forecast_rows = Object.keys(keys);
                                forecast_rows.map((data, i) => {
                                    let dd = {
                                        key: data,
                                        value: (data.replace(/_/g, " ")).toUpperCase()
                                    }
                                    forecast_row.push(dd);
                                })

                                let wos = {
                                    key: 'wos',
                                    value: 'Week Of Supply'
                                }
                                forecast_row.push(wos);
                            }

                            if (WI_sum[0].unit_sales == null && WI_sum[0].sales == null && WI_sum[0].receipts == null && WI_sum[0].on_hand == null) {
                                let sql = `SELECT sum(unit_sales) as unit_sales, sum(unit_sales * auv) as sales, sum(target_oh - on_hand) as receipts, sum(on_hand) as on_hand FROM td_forecasts as td join org_classes as oc on td.class_id=oc.id WHERE week_id='${d.week_id}' ${search_query}`;

                                //console.log(sql, d.week_id, search_query);
                                await sequelize.query(sql, {
                                    replacements: replacement,
                                    type: sequelize.QueryTypes.SELECT
                                }).then(async WI_sum2 => {
                                    let wi_sum2 = await WI_sum2;
                                    wi_sum2[0]['color'] = '#c6f5f9';
                                    // console.log('wi_sum2[0]wi_sum2[0]wi_sum2[0]', wi_sum2);
                                    WI_sum = wi_sum2;
                                });

                            }


                            tbl.push({
                                [d.week_id]: await WI_sum
                            })
                        }

                        if (counter == WI.length) {
                            return resolve(tbl);
                        }
                        counter++;
                        //console.log(d, tbl)
                    }).catch(err => {
                        return reject(`forecastValue error : ${err.message}`);

                    });
                }
            })

            sumKP.then(async (tbl) => {

                //console.log('999999999999999', tbl);

                let col = [];
                WI.forEach(element => {
                    col.push(`'${element.week_id}'`);
                });
                //console.log(col);

                let sql = `SELECT WeekID, DATE_FORMAT(Date,'%c/%e') as Date FROM fiscal_cals WHERE WeekID IN (${col.toString()}) and DayOfWeek ="Sunday" ORDER BY WeekID DESC`;
                await db.sequelize.query(sql, {
                    type: sequelize.QueryTypes.SELECT
                }).then(async forecastColumn => {
                    forecast_col = await forecastColumn;

                    let table_val = tbl;

                    let forecast_col_sort = forecast_col.sort((a, b) => (a.WeekID > b.WeekID) ? 1 : ((b.WeekID > a.WeekID) ? -1 : 0));

                    table_val.sort((a, b) => {
                        const a_key = Object.keys(a);
                        const a_value = a[a_key];
                        const b_key = Object.keys(b);
                        const b_value = b[b_key];

                        if (a_value == b_value) return 0;
                        return a_value > b_value ? 1 : -1;
                    });

                    // console.log('forecast_col_sort', forecast_col_sort);
                    // console.log('table_val', table_val);

                    for (let index = 0; index < forecast_col_sort.length; index++) {
                        const WeekID = forecast_col_sort[index].WeekID;
                        // console.log('element', WeekID, 'tbl[index]', table_val[index][WeekID][0]);

                        let unit_sales = table_val[index][WeekID][0].unit_sales;
                        if (unit_sales == null) {
                            table_val[index][WeekID][0].unit_sales = 0;
                        }

                        let sales = table_val[index][WeekID][0].sales;
                        if (sales == null) {
                            table_val[index][WeekID][0].sales = 0;
                        }

                        let receipts = table_val[index][WeekID][0].receipts;
                        if (receipts == null) {
                            table_val[index][WeekID][0].receipts = 0;
                        }

                        let OH = table_val[index][WeekID][0].on_hand;
                        if (OH == null) {
                            table_val[index][WeekID][0].on_hand = 0;
                        }
                        // table_val[index][WeekID][0].wos = 0;


                        var oh = 0;
                        var unit_sale = 0;
                        let bal = 0;

                        let interval = 0;
                        let zero_count = 0;
                        let minus_count = 1;
                        var prev = 0;
                        var wos = 0;

                        for (let [i, k] of table_val.entries()) {

                            let key = Object.keys(k);
                            let key_week_id = key[0];

                            unit_sale = k[key_week_id][0].unit_sales;
                            // oh = k[key_week_id][0].OH;

                            if (key_week_id >= WeekID) {
                                if (interval == 0 && key_week_id == WeekID) {

                                    // console.log(key_week_id, ' k[key_week_id][0].OH', k[key_week_id][0].OH)
                                    oh = k[key_week_id][0].on_hand;

                                    bal = oh - unit_sale;
                                    prev = bal;

                                    //console.log('if i zeo ', oh, unit_sale, wos)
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
                                            // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                                            if (unit_sale) {
                                                table_val[index][WeekID][0].wos = wos;
                                            } else {
                                                table_val[index][WeekID][0].wos = 0;
                                            }
                                        } else {

                                            var a = minus_count - 1;
                                            var b = prev / unit_sale;
                                            wos = a + b;

                                            // table_val[index][WeekID][0].wos = bal + '  ' + (wos);
                                            table_val[index][WeekID][0].wos = wos.toFixed(1);
                                            //
                                        }
                                    }

                                } else {

                                    /**:-To be countinue -:**/
                                    table_val[index][WeekID][0].wos = minus_count;
                                    minus_count++;
                                }

                                // console.log(WeekID, '***********', i, key[0], oh, unit_sale, bal)
                                // console.log(WeekID, '*********** index: ', i, key[0], oh, unit_sale, bal);

                            }

                        }
                    }

                    return resolve({
                        forecastValue: tbl,
                        forecastRow: forecast_row,
                        forecastColumn: forecast_col
                    });
                }).catch(err => {
                    return reject(`forecastColumn error : ${err.message}`);
                });
            })
        } else {
            return resolve({
                forecastValue: tbl,
                forecastRow: forecast_row,
                forecastColumn: forecast_col
            });
        }

    }).catch(err => {
        return reject(`${err.message}`);

    });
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

    //console.log('start_quarterstart_quarterstart_quarter', start_quarter);
    if (start_quarter) {
        let start_week = (start_quarter).split("_");
        let start_qrt = start_week[0];
        let start_year = start_week[1];

        //console.log('************', start_quarter, start_week, start_qrt, start_year);

        let sql_fs = `SELECT FormatedDate FROM fiscal_cals WHERE Year = '${start_year}' AND Quarter LIKE '${start_qrt}' order by FormatedDate asc limit 1`;

        //let sql = `SELECT distinct week_id FROM td_actuals order by week_id desc limit 13`;

        await db.sequelize.query(sql_fs, {
            type: sequelize.QueryTypes.SELECT
        }).then(async startQtr => {
            // console.log('start_quarter', await startQtr);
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
        //console.log('************', end_quarter, end_weak, end_qrt, end_year);

        let sql_fs = `SELECT FormatedDate FROM fiscal_cals WHERE Year = '${end_year}' AND Quarter LIKE '${end_qrt}' order by FormatedDate desc limit 1`;

        //let sql = `SELECT distinct week_id FROM td_actuals order by week_id desc limit 13`;

        await db.sequelize.query(sql_fs, {
            type: sequelize.QueryTypes.SELECT
        }).then(async endQtr => {
            if (endQtr.length > 0) {
                endQuarter = endQtr[0].FormatedDate;
            }
            //console.log('endQuarter', endQuarter);
        }).catch(err => {
            console.log(`endQuarter error : ${err.message}`);
            return reject(`endQuarter error : ${err.message}`);
        });
    }


    //console.log('startQuarter', startQuarter, 'endQuarter', endQuarter);



    if (startQuarter && endQuarter) {
        // let sql_fs = `SELECT count(DISTINCT Year, WeekID) as count  FROM fiscal_cals WHERE FormatedDate >='${startQuarter}' and FormatedDate <= '${endQuarter}'`;
        let sql_fs = `SELECT DISTINCT Year, WeekID as week_id,DATE_FORMAT(Date,'%c/%e') as Date   FROM fiscal_cals WHERE FormatedDate >='${startQuarter}' and FormatedDate <= '${endQuarter}' and DayOfWeek ="Sunday" order by WeekID desc`;

        //let sql = `SELECT distinct week_id FROM td_actuals order by week_id desc limit 13`;

        await db.sequelize.query(sql_fs, {
            type: sequelize.QueryTypes.SELECT
        }).then(async WeekIDCount => {

            // console.log('count', WeekIDCount);
            /* if (WeekIDCount.length > 0) {
               WeekCount = await WeekIDCount[0].count;
             }*/
            WeekCount = await WeekIDCount;

            return resolve(WeekCount)
            //console.log('endQuarter', endQuarter);
        }).catch(err => {
            let msg = `endQuarter value error : ${err.message}`;
            logger.error(msg);
            return reject(msg);
        });

    }


});

exports.latestWeekID = async () => new Promise(async (resolve, reject) => {

    let week_id = [];
    let cur_date = date.format(new Date(), 'YYYY-M-D');

    let sql_fs = `SELECT DISTINCT Year, WeekID as week_id,DATE_FORMAT(Date,'%c/%e') as Date FROM fiscal_cals where WeekID <= (SELECT WeekID FROM fiscal_cals where Date='${cur_date}' limit 1) and DayOfWeek ="Sunday" order by WeekID DESC limit 13`


    await db.sequelize.query(sql_fs, {
        type: sequelize.QueryTypes.SELECT
    }).then(async WeekID => {
        if (WeekID.length > 0) {
            week_id = await WeekID;
        }
        return resolve(week_id)

    }).catch(err => {
        let msg = `latestWeekID value error : ${err.message}`;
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
        let msg = `clasIdForH2Productlist value error : ${err.message}`;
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
        let msg = `clasIdForH3SubTypeProductList value error : ${err.message}`;
        logger.error(msg);
        return reject(msg);
    });
})