const util = require('util')
const gc = require('./../config/storage.config')
const bucket = gc.bucket(process.env.BUCKET_NAME) // should be your bucket name
const sharp = require('sharp');
const path = require("path");
const fs = require('fs');
const sizes =
  /**
   *
   * @param { File } object file object that will be uploaded
   * @description - This function does the following
   * - It uploads a file to the image bucket on Google Cloud
   * - It accepts an object as an argument with the
   *   "originalname" and "buffer" as keys
   */

  exports.uploadImage = (file) => new Promise((resolve, reject) => {
    const {
      originalname,
      buffer
    } = file

    let new_file_name = originalname.replace(/ /g, "_");

    const blob = bucket.file(process.env.LOGO_DIR + new_file_name);
    const blobStream = blob.createWriteStream({
      resumable: false
    });

    blobStream.on('finish', () => {
      let url = `${process.env.STORAGE_BASE_URL}${process.env.BUCKET_NAME}/${process.env.LOGO_DIR}${new_file_name}`
      resolve(url)
    }).on('error', (err) => {
      reject(`Unable to upload image, something went wrong :  ${err}`);
    }).end(buffer);

  });



exports.readFile = (file_name) => new Promise((resolve, reject) => {

  let localFilename = path.join(__dirname, '../../uploads/script/treez_import/td_action.csv');
  let bucket_path = `${process.env.CSV_DIR}csv/${file_name}`;
  const remoteFile = bucket.file(bucket_path);
  const file = bucket.file(bucket_path);
  const blobStream = remoteFile.createReadStream();

  blobStream.on('finish', (res) => {
      resolve(res)
    }).on('error', (err) => {
      reject(`Unable to read file, something went wrong :  ${err}`);
    }).on('data', async function (row) {

      console.log('row', row);
    }).on('end', function (res) {
      // The file is fully downloaded.
      resolve(res);
    })
    .pipe(fs.createWriteStream(localFilename));
});



exports.gcUpload = (file, file_name, dir = process.env.PROFILE_IMAGE_DIR, sub_dir = 'original') => new Promise(async (resolve, reject) => {
  let new_file_name = file_name;

  const blob = bucket.file(dir + sub_dir + '/' + new_file_name);
  const blobStream = blob.createWriteStream({
    resumable: false
  });

  blobStream.on('finish', () => {
    let url = `${process.env.STORAGE_BASE_URL}${process.env.BUCKET_NAME}/${dir}${sub_dir}/${new_file_name}`
    resolve(url)
  }).on('error', (err) => {
    reject(`Unable to upload image, something went wrong :  ${err}`);
  }).end(file);
});

exports.corpImage = (file, file_name, dir, sizes = [{
    sub_folder_name: 'thumb',
    width: 60
  },
  {
    sub_folder_name: 'preview',
    width: 200

  },
  {
    sub_folder_name: 'original',
    width: null

  }
]) => new Promise(async (resolve, reject) => {
  const {
    originalname,
    buffer
  } = file;

  let uploadedUrl = [];

  // Array to store promises
  let promises = []

  // Loop through your images
  sizes.map(async (currentValue, index, arr) => {
    // Create a new promise, adding it to the array
    promises.push(new Promise((resolve, reject) => {
      const srp = sharp(buffer);
      if (currentValue.sub_folder_name != 'original') {
        srp.resize({
          width: currentValue.width
        });
      }

      srp.png()
        .toBuffer(async (err, data, info) => {
          if (err) {
            reject(err);
          }

          let fs = await this.gcUpload(data, file_name + '.' + info.format, dir, currentValue.sub_folder_name);
          uploadedUrl.push({
            [currentValue.sub_folder_name]: fs
          });
          resolve();
        });
    }));
  })

  // Wait until all promises in the promises array are resolved
  Promise.all(promises)
    .then(() => {
      resolve(uploadedUrl);
    });
});

exports.gcDelete = (file_name, dir = process.env.PROFILE_IMAGE_DIR, sub_dir = 'original') => new Promise(async (resolve, reject) => {
  let new_file_name = file_name;
  let bucket_path = `${dir}${sub_dir}/${new_file_name}`;
  const file = bucket.file(bucket_path);

  await file.exists().then(async (data) => {
    if (data[0]) {
      await file.delete(function (err, apiResponse) {
        if (err) {
          reject(err)
        }
        resolve(true)
      });
    } else {
      resolve(`File not found: ${bucket_path}`)
    }
  });
});

exports.deleteGCFile = (file_name, dir, sub_folder = [{
    sub_folder_name: 'thumb'
  },
  {
    sub_folder_name: 'preview'

  },
  {
    sub_folder_name: 'original'

  }
]) => new Promise(async (resolve, reject) => {

  let deletedUrl = [];

  // Array to store promises
  let promises = []

  // Loop through your images
  sub_folder.map(async (currentValue, index, arr) => {
    // Create a new promise, adding it to the array
    promises.push(new Promise(async (resolve, reject) => {
      let delete_status = await this.gcDelete(file_name, dir, currentValue.sub_folder_name);
      deletedUrl.push({
        [currentValue.sub_folder_name]: file_name,
        status: delete_status
      });

      resolve();
    }));
  })

  // Wait until all promises in the promises array are resolved
  Promise.all(promises)
    .then(() => {
      resolve(deletedUrl);
    }).catch((err) => {
      reject(err);
    });
});