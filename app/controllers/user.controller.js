const db = require("../models");

const User = db.user;
const Role = db.role;
const logger = require("../helpers/logging");
const {
  uploadImage,
  corpImage,
  deleteGCFile

} = require('../helpers/image.helper');

const {
  randomString
} = require("../helpers/crypto.helper");

exports.allAccess = (req, res) => {
  res.status(200).send("Public Content.");
};

exports.userBoard = (req, res) => {
  res.status(200).send("User Content." + req.userName);
};

exports.adminBoard = (req, res) => {
  res.status(200).send("Admin Content.");
};

exports.moderatorBoard = (req, res) => {
  res.status(200).send("Moderator Content.");
};
exports.orgTest = (req, res) => {
  res.status(200).send("orgTest Content.");
};




// upload image
exports.sharp = async (req, res, next) => {
  try {
    const raw_file = req.file;
    let file_name = randomString(10);
    let dir = process.env.PROFILE_IMAGE_DIR;
    let sizes = [{
        sub_folder_name: 'original',
        width: null
      }, {
        sub_folder_name: 'thumb',
        width: 60
      },
      {
        sub_folder_name: 'preview',
        width: 200

      }
    ];
    const imageUrl = await corpImage(raw_file, file_name, dir, sizes);

    res
      .status(200)
      .json({
        message: "You have uploaded the image successfully.",
        data: imageUrl
      })
  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} -  error : ${JSON.stringify(error)}`;

    logger.error(msg);
    next(msg);
  }
};
// upload image
exports.gcDelete = async (req, res, next) => {
  try {
    const file_name = '1597924779894c00d957f41.png';

    let dir = process.env.PROFILE_IMAGE_DIR;
    let sub_folder_name = [{
        sub_folder_name: 'original'
      }, {
        sub_folder_name: 'thumb'
      },
      {
        sub_folder_name: 'preview'

      }
    ];


    const file_delete = await deleteGCFile(file_name, dir, sub_folder_name);
    res
      .status(200)
      .json({
        message: "You have delete the image successfully.",
        data: file_delete
      })
  } catch (error) {
    let msg = `${process.env.SERVER_VERSION} -  error : ${JSON.stringify(error)}`;

    logger.error(msg);

    next(msg);
  }
};