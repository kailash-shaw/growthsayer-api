const db = require("../models");
const Op = db.Sequelize.Op;

const {
  body,
  param,
  query,
  check,
  validationResult
} = require('express-validator');

const {
  getOrgPubKey
} = require("../helpers/user.helper");

const {
  groupByArrayKey
} = require("../helpers/crypto.helper");

const logger = require("../helpers/logging");

exports.hierarchyList = (req, res) => {


  const sql = `SELECT c.masking_id, m1.meta_name as h1_meta_name,m2.meta_name as h2_meta_name,m3.meta_name as h3_meta_name FROM class_details as h1 join class_details as h2 on h1.class_id=h2.class_id join class_details as h3 on h3.class_id=h2.class_id join classes as c on h3.class_id=c.id join metas as m1 on m1.id=h1.meta_id join metas as m2 on m2.id=h2.meta_id join metas as m3 on m3.id=h3.meta_id where h1.meta_type="h1" and h2.meta_type="h2" and h3.meta_type="h3" order by c.masking_id`;

  db.sequelize.query(sql, {
    type: db.sequelize.QueryTypes.SELECT
  }).then(async clsHir => {
    res.status(200).send({
      classHierarchyList: await clsHir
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

exports.menuList = (req, res) => {
  //admin menu list
  const sql = `SELECT c.id as class_id, c.masking_id, h1.meta_id as h1_meta_id,m1.masking_id as h1_masking_id, m1.meta_name as h1_meta_name,h2.meta_id as h2_meta_id, m2.masking_id as h2_masking_id, m2.meta_name as h2_meta_name, h3.meta_id as h3_meta_id, m3.masking_id as h3_masking_id, m3.meta_name as h3_meta_name FROM class_details as h1 join class_details as h2 on h1.class_id=h2.class_id join class_details as h3 on h3.class_id=h2.class_id join classes as c on h3.class_id=c.id join metas as m1 on m1.id=h1.meta_id join metas as m2 on m2.id=h2.meta_id join metas as m3 on m3.id=h3.meta_id where h1.meta_type="h1" and h2.meta_type="h2" and h3.meta_type="h3" order by m1.masking_id, m2.meta_name, m3.meta_name`;

  db.sequelize.query(sql, {
    type: db.sequelize.QueryTypes.SELECT,
    raw: true
  }).then(async clsHir => {
    let menu = [];
    var product = groupByArrayKey(clsHir, 'h1_meta_name');
    for (const property in product) {
      let subProduct = groupByArrayKey(clsHir, 'h2_meta_name');
      menu.push({
        [property]: subProduct
      });
    }

    res.status(200).send({
      menuList: menu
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


exports.orgMenuList = async (req, res) => {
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
  //org menu list

  const sql = `SELECT c.id as class_id, c.masking_id, h1.meta_id as h1_meta_id,m1.masking_id as h1_masking_id, om1.meta_name as h1_meta_name,h2.meta_id as h2_meta_id, m2.masking_id as h2_masking_id, om2.meta_name as h2_meta_name, h3.meta_id as h3_meta_id, m3.masking_id as h3_masking_id, om3.meta_name as h3_meta_name,
  h1.meta_type as h1_meta_type, h2.meta_type as h2_meta_type, h3.meta_type as h3_meta_type
  FROM ${org.db_name}.org_class_details as h1 
  join ${org.db_name}.org_class_details as h2 on h1.class_id=h2.class_id 
  join ${org.db_name}.org_class_details as h3 on h3.class_id=h2.class_id 
  join ${org.db_name}.org_classes as c on h3.class_id=c.id 
  join ${process.env.DB_DATABASE}.metas as m1 on m1.id=h1.meta_id 
  join ${process.env.DB_DATABASE}.metas as m2 on m2.id=h2.meta_id 
  join ${process.env.DB_DATABASE}.metas as m3 on m3.id=h3.meta_id
  
  join ${org.db_name}.org_metas as om1 on om1.id = h1.local_meta_id 
  join ${org.db_name}.org_metas as om2 on om2.id = h2.local_meta_id 
  join ${org.db_name}.org_metas as om3 on om3.id = h3.local_meta_id

  where h1.meta_type="h1" and h2.meta_type="h2" and h3.meta_type="h3" order by m1.masking_id,m2.meta_name, m3.meta_name`;

  db.sequelize.query(sql, {
    type: db.sequelize.QueryTypes.SELECT,
    raw: true
  }).then(async clsHir => {
    let menu = [];
    var product = groupByArrayKey(clsHir, 'h1_meta_name');

    for (const property in product) {
      let subProduct = groupByArrayKey(product[property], 'h2_meta_name');
      menu.push({
        [property]: subProduct
      });
    }

    return res.status(200).send({
      menuList: menu,

    });

  }).catch(err => {
    let msg = `${process.env.SERVER_VERSION} - error : ${err.message}`;

    logger.error(msg);

    return res.status(200).send({
      "errors": [{
        "msg": msg
      }]
    });
  });
};

exports.validate = (method) => {
  switch (method) {
    case 'hierarchyList': {
      return [
        check('name').not().isEmpty().withMessage("Please enter address."),
        check('org_type_id').not().isEmpty().withMessage("Please provide organization type."),
        check('status_id').not().isEmpty().withMessage("Please provide organization status.")
      ];
    }
    case 'orgMenuList': {
      return [
        check('org_public_id').not().isEmpty().withMessage("Please provide organization public id.")
      ];
    }
  }
};