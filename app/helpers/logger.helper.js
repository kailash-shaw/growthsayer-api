const db = require("../models");
const orgConnection = require("../models/org_models");
const {
    getLocPubKey,
    getOrgPubKey,
    getOrgByUserPubKey,
    getOrgByUserID,
    getUserPubKey,
    getUserId
} = require("../helpers/user.helper");

const logger = require("../helpers/logging");

exports.log = async (db_name, data) => new Promise(async (resolve, reject) => {

    const {
        sequelize,
        orgLog
    } = orgConnection(`${db_name}`);

    await orgLog.create(data).then(async log_added => {
        return resolve(log_added);
    }).catch(err => {
        return reject(err.message);
    });
});

exports.userLog = async (logMsg = {
    public_key: false,
    page_id: 0,
    event: '',
    detail: '',
    logger_text: '',
    user_id: '',
    errorType: 'error'
}) => new Promise(async (resolve, reject) => {
    if (logMsg.user_id) {
        let userDetail = {};
        if (logMsg.public_key == true) {
            userDetail = await getUserPubKey(logMsg.user_id);
        } else {
            userDetail = await getUserId(logMsg.user_id);
        }


        if (userDetail.user_type_id != 1) {
            let userDetails = {
                user_id: userDetail.id,
                user_public_id: userDetail.public_id,
                first_name: userDetail.first_name,
                last_name: userDetail.last_name,
                email: userDetail.email,
                phone_no: userDetail.phone_no,
                user_type_id: userDetail.user_type_id
            };

            let org_db = await getOrgByUserID(userDetail.id);

            if (org_db) {
                let log_data = {
                    user_id: userDetail.id,
                    page_id: logMsg.page_id,
                    event: logMsg.event,
                    detail: logMsg.detail
                };
                await this.log(org_db.db_name, log_data);
                userDetails.organization_name = org_db.name;
            }


            let msg = `${process.env.SERVER_VERSION} - ${logMsg.logger_text}. The details of user is : \'${JSON.stringify(userDetails)}\'.`;

            if (logMsg.errorType == 'error') {
                logger.error(msg);
            } else {
                logger.info(msg);
            }
        }

    } else {
        console.log('no user id found');
    }


    return resolve(1);

});