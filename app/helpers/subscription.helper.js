const db = require("../models");
const SubscriptionPlan = db.SubscriptionPlan;



exports.getSubPlan = (sub_id) => {
    return new Promise((resolve, reject) => {
        SubscriptionPlan.findOne({
            where: {
                id: sub_id,
            }
        }).then(loc => {
            resolve(loc);
        }).catch(err => {
            reject(new Error('Server Error'));
        });
    });
}
exports.getSubPlanList = (sub_plan_id) => {
    return new Promise((resolve, reject) => {
        let sub_q = {
            //id: sub_plan_id
        }
        if (sub_plan_id == 'all') {
            //
        } else if (sub_plan_id != '' || sub_plan_id == 0) {
            sub_q.id = sub_plan_id;
        }
        SubscriptionPlan.findAll({
            where: sub_q
        }).then(async subPlan => {


            let sql = `SELECT  SF.id, SF.name,SPF.plan_id

                    FROM subscription_features as SF
                    INNER JOIN subscription_plans_features as SPF ON SF.id = SPF.feature_id
                    
                    WHERE SF.status_id != '3'`;

            db.sequelize.query(sql, {
                replacements: {},
                type: db.sequelize.QueryTypes.SELECT
            }).then(feature => {
                let subF = [];
                subPlan.map(plan => {
                    let d = plan.dataValues;
                    let FT = [];
                    feature.map((data) => {
                        if (data.plan_id == d.id) {
                            let kl = data;
                            delete kl.plan_id;
                            FT.push(kl)
                        }
                        d.features = FT;
                    })
                    subF.push(d);
                });
                resolve(subF);
            });
        }).catch(err => {
            reject(new Error('Server Error'));
        });
    });
};

exports.tdActualAuvSum = async (date, db_name) => {
    const orgConnection = require("../models/org_models");
    const {
        sequelize
    } = orgConnection(db_name);

    let sum = 0.00;
    return new Promise(async (resolve, reject) => {
        await sequelize.query(`SELECT distinct week_id FROM td_actuals order by week_id desc limit 5`, {
            type: sequelize.QueryTypes.SELECT
        }).then(async filter_week_id => {
            console.log('filter_week_id', filter_week_id);

            let wk = [];
            filter_week_id.forEach(element => {
                wk.push(element.week_id);
            });
            Promise.all(
                wk.map(async (d, i) => {
                    await sequelize.query(`SELECT sum(auv*unit_sales) as value FROM td_actuals WHERE week_id='${d}'`, {
                        type: sequelize.QueryTypes.SELECT
                    }).then(async values1 => {
                        console.log('values1', values1, 'week_id', d);
                        let values = await values1;
                        if (values.length > 0) {
                            if (values[0].value) {
                                let v = 0.00;
                                if (i == 4) {
                                    v = parseFloat(values1[0].value) / 4;
                                } else {
                                    v = parseFloat(values1[0].value);
                                }
                                sum = parseFloat(v) + sum;
                            }
                        }
                    });
                })
            ).then(() => {
                resolve(sum);
            });
        });

    });
}

exports.tdActualAuvSum_bkp_07_11_2020 = async (date, db_name) => {
    const orgConnection = require("../models/org_models");
    const {
        sequelize
    } = orgConnection(db_name);

    let sum = 0.00;
    return new Promise(async (resolve, reject) => {
        let today = date.format(new Date(), 'YYYY-M-D');
        //td actual last five order by desc
        await db.sequelize.query(`SELECT WeekID FROM fiscal_cals WHERE date="${today}"`, {
            type: sequelize.QueryTypes.SELECT
        }).then(async WeekID => {
            let Week_ID = WeekID[0].WeekID
            await db.sequelize.query(`SELECT distinct WeekID FROM fiscal_cals WHERE WeekID < '${Week_ID}' order by WeekID desc limit 5`, {
                type: sequelize.QueryTypes.SELECT
            }).then(async filter_week_id => {
                console.log('Week_ID', Week_ID, 'filter_week_id', filter_week_id);

                let wk = [];
                filter_week_id.forEach(element => {
                    wk.push(element.WeekID);
                });
                Promise.all(
                    wk.map(async (d, i) => {
                        await sequelize.query(`SELECT sum(auv*unit_sales) as value FROM td_actuals WHERE week_id='${d}'`, {
                            type: sequelize.QueryTypes.SELECT
                        }).then(async values1 => {
                            console.log('values1', values1, 'week_id', d);
                            let values = await values1;
                            if (values.length > 0) {
                                if (values[0].value) {
                                    let v = 0.00;
                                    if (i == 4) {
                                        v = parseFloat(values1[0].value) / 4;
                                    } else {
                                        v = parseFloat(values1[0].value);
                                    }
                                    sum = parseFloat(v) + sum;
                                }
                            }
                        });
                    })
                ).then(() => {
                    resolve(sum);
                })
            });
        });
    });
}