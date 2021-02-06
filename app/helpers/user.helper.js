const orgConnection = require("../models/org_models");
const db = require("../models");
const Org = db.organization;
const orgLocation = db.orgLocation;
const User = db.user;
const Meta = db.Meta;
const Taxonomy = db.Taxonomy;
const Class = db.Class;
const ClassDetail = db.ClassDetail;

const sgMail = require('@sendgrid/mail')
sgMail.setApiKey(process.env.SENDGRID_API_KEY)

exports.getLocPubKey = (public_key, db_name) => {
    return new Promise((resolve, reject) => {
        if (!db_name || !public_key) {
            reject('Database name not found.');
        }
        const orgLocation = orgConnection(`org${org.id}`).organizationLocation;
        orgLocation.findOne({
            where: {
                public_id: public_key,
            }
        }).then(loc => {
            resolve(loc);
        }).catch(err => {
            reject(`getLocPubKey  Error : ${err.message}`);
        });
    });
}

exports.getOrgPubKey = (public_key) => {
    return new Promise((resolve, reject) => {
        Org.findOne({
            where: {
                public_id: public_key,
            }
        }).then(loc => {
            resolve(loc);
        }).catch(err => {
            reject(`getOrgPubKey Error : ${err.message}`);
        });
    });
}
exports.getOrgByID = (id) => {
    return new Promise((resolve, reject) => {
        Org.findOne({
            where: {
                id: id,
            }
        }).then(loc => {
            resolve(loc);
        }).catch(err => {
            reject(`getOrgByID Error : ${err.message}`);
        });
    });
}

exports.getUserPubKey = (public_key) => {
    return new Promise((resolve, reject) => {
        User.findOne({
            where: {
                public_id: public_key,
            }
        }).then(loc => {
            resolve(loc);
        }).catch(err => {
            reject(`getUserPubKey Error : ${err.message}`);
        });
    });
}

exports.getUserId = (id) => {
    let userDetail = null;
    return new Promise((resolve, reject) => {
        User.findOne({
            where: {
                id: id,
            }
        }).then(async user => {
            userDetail = await user;
            if (userDetail) {
                resolve(userDetail);
            } else {
                resolve(userDetail);
            }
        }).catch(err => {
            reject(`getUserId Error : ${err.message}`);
        });
    });
}
exports.getOrgByUserPubKey = async (user_public_key) => {
    var orgDetail = null;

    let user = await this.getUserPubKey(user_public_key);

    return new Promise(async (resolve, reject) => {

        if (user) {
            await db.sequelize.query(`SELECT * from organizations where id =:organization_id`, {
                replacements: {
                    organization_id: user.organization_id
                },
                type: db.sequelize.QueryTypes.SELECT
            }).then(async (org) => {
                orgDetail = await org;
                if (orgDetail.length > 0) {
                    return resolve(orgDetail[0]);
                } else {
                    return resolve(orgDetail);
                }
            }).catch((err) => {
                return reject(`getOrgByUserPubKey error : ${err.message}`);
            })
        } else {
            return resolve(orgDetail);
        }

    });
};
exports.getOrgByUserID = async (user_id) => {
    var orgDetail = null;

    let user = await this.getUserId(user_id);

    return new Promise(async (resolve, reject) => {

        if (user) {
            await db.sequelize.query(`SELECT * from organizations where id =:organization_id`, {
                replacements: {
                    organization_id: user.organization_id
                },
                type: db.sequelize.QueryTypes.SELECT
            }).then(async (org) => {
                orgDetail = await org;
                if (orgDetail.length > 0) {
                    return resolve(orgDetail[0]);
                } else {
                    return resolve(orgDetail);
                }
            }).catch((err) => {
                return reject(`getOrgByUserID error : ${err.message}`);
            })
        } else {
            return resolve(orgDetail);
        }

    });
};
exports.getClassMetaId = (meta_name) => {
    return new Promise((resolve, reject) => {
        Meta.findOne({
            where: {
                meta_name: meta_name,
                status_id: "1"
            }
        }).then(result => {
            resolve(result);
        }).catch(err => {
            reject(`getClassMetaId Error : ${err.message}`);
        });
    });
}

exports.getClassMetaName = (meta_id) => {
    return new Promise((resolve, reject) => {
        Meta.findOne({
            where: {
                id: meta_id,
                status_id: "1"
            }
        }).then(result => {
            resolve(result);
        }).catch(err => {
            reject(`getClassMetaName Error : ${err.message}`);
        });
    });
}

exports.getClassId = (masking_id) => {
    return new Promise((resolve, reject) => {
        Class.findOne({
            where: {
                masking_id: masking_id,
                status_id: "1"
            }
        }).then(result => {
            resolve(result);
        }).catch(err => {
            reject(`getClassId Error : ${err.message}`);
        });
    });
}

exports.getClassDetailsById = (class_id) => {
    return new Promise((resolve, reject) => {
        ClassDetail.findAll({
            where: {
                class_id: class_id
            }
        }).then(result => {
            resolve(result);
        }).catch(err => {
            reject(`getClassDetailsById Error : ${err.message}`);
        });
    });
}
exports.getClassMetaIdFromTaxonomy = (tag_name, tag_type) => {

    return new Promise((resolve, reject) => {
        Meta.findOne({
            where: {
                meta_name: tag_name,
                status_id: "1"
            }
        }).then(async result => {

            resolve(result);

        }).catch(err => {
            reject(`getClassMetaIdFromTaxonomy Error : ${err.message}`);
        });
    });
};

exports.getOrgMeta = (db_name, meta_name) => {
    const {
        orgMeta
    } = orgConnection(db_name);

    return new Promise(async (resolve, reject) => {
        /***:- Find organizationLocation id -:****/
        await orgMeta.findOne({
            where: {
                meta_name: meta_name
            }
        }).then(result => {
            if (result != null) {
                resolve(result.id);
            } else {
                orgMeta.create({
                    meta_name: meta_name
                }).then(result => {
                    resolve(result.id);
                });
            }

        }).catch((err) => {
            reject(`getOrgMeta Error : ${err.message}`);
        });
    });
};

exports.getOrgProduct = (db_name, masking_id) => {
    const {
        orgProduct
    } = orgConnection(db_name);

    return new Promise(async (resolve, reject) => {
        /***:- Find product id -:****/
        await orgProduct.findOne({
            where: {
                masking_id: masking_id
            }
        }).then((result) => {
            resolve(result);
        }).catch((err) => {
            reject(`getOrgProduct Error : ${err.message}`);
        });
    });
};

exports.getFiscalCals = (WeekID) => {

    return new Promise(async (resolve, reject) => {
        /***:- Find product id -:****/
        await db.sequelize.query(`SELECT * from fiscal_cals where WeekID =:WeekID`, {
            replacements: {
                WeekID: WeekID
            },
            type: db.sequelize.QueryTypes.SELECT
        }).then((result) => {
            resolve(result);
        }).catch((err) => {
            reject(`getFiscalCals Error : ${err.message}`);
        });
    });
};


exports.getOrgDistributor = (db_name, masking_id) => {
    const {
        orgDistributor
    } = orgConnection(db_name);

    return new Promise(async (resolve, reject) => {
        /***:- Find orgDistributor id -:****/
        await orgDistributor.findOne({
            where: {
                masking_id: masking_id
            }
        }).then((result) => {
            resolve(result);
        }).catch((err) => {
            reject(`getOrgDistributor Error : ${err.message}`);
        });
    });
};

exports.getOrgLocation = (db_name, masking_id) => {
    const {
        organizationLocation
    } = orgConnection(db_name);

    return new Promise(async (resolve, reject) => {
        /***:- Find organizationLocation id -:****/
        await organizationLocation.findOne({
            where: {
                masking_id: masking_id
            }
        }).then((result) => {
            resolve(result);
        }).catch((err) => {
            reject(`getOrgLocation Error : ${err.message}`);
        });
    });
};

exports.sendMail = (mail_content) => {

    var mail_body = `<p>${mail_content.message}</p>`
    const msg = {
        to: mail_content.to,
        from: process.env.SENDGRID_SENDER_MAIL,
        subject: mail_content.subject,
        //text: 'and easy to do anywhere, even with Node.js',
        html: mail_body,
    }

    return new Promise((resolve, reject) => {
        sgMail.send(msg).then(() => {
            resolve('mail sent');
        }).catch((err) => {
            reject(`sendMail Error : ${err.message}`);
        });
    });
};

exports.sortByAttribute = (array, ...attrs) => {
    // generate an array of predicate-objects contains
    // property getter, and descending indicator
    let predicates = attrs.map(pred => {
        let descending = pred.charAt(0) === '-' ? -1 : 1;
        pred = pred.replace(/^-/, '');
        return {
            getter: o => o[pred],
            descend: descending
        };
    });
    // schwartzian transform idiom implementation. aka: "decorate-sort-undecorate"
    return array.map(item => {
            return {
                src: item,
                compareValues: predicates.map(predicate => predicate.getter(item))
            };
        })
        .sort((o1, o2) => {
            let i = -1,
                result = 0;
            while (++i < predicates.length) {
                if (o1.compareValues[i] < o2.compareValues[i]) result = -1;
                if (o1.compareValues[i] > o2.compareValues[i]) result = 1;
                if (result *= predicates[i].descend) break;
            }
            return result;
        })
        .map(item => item.src);
}