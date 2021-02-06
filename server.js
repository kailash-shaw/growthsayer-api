const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const bearerToken = require('express-bearer-token');
const multer = require('multer');
const upload = multer();

const app = express();
require('dotenv').config();


app.use(bearerToken());

const multerMid = multer({
  storage: multer.memoryStorage(),
  //dest: './tmp/',
  limits: {
    // no larger than 5mb.
    fileSize: 5 * 1024 * 1024,
  }
});

/*const multerMid = multer({
  // storage: multer.memoryStorage(),
  dest: './tmp/',
  limits: {
    // no larger than 5mb.
    fileSize: 5 * 1024 * 1024,
  }
});*/

//app.disable('x-powered-by')
app.use(multerMid.single('file'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({
  extended: false
}))

//const {logger}=require("./app/helpers/logging")
const logger = require("./app/helpers/logging");

var corsOptions = {
  //origin: "http://localhost:8081"
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'X-Access-Token',
    'Authorization',
    'Access-Control-Allow-Headers',
    'Access-Control-Allow-Origin',
    'Access-Control-Allow-Credentials',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
  ],
  origin: [
    'http://localhost:3000',
    'https://dev.growthsayer.com',
    'https://app.growthsayer.com',
    'https://dr751ou1yra04.cloudfront.net',
    'http://app.growthsayer.jeffditoro.com',
    'http://growthsayer.jeffditoro.com',
    'https://app.growthsayer.jeffditoro.com',
    'https://growthsayer.jeffditoro.com',

    'http:/ai-dev.growthsayer.com',
    'https:/ai-dev.growthsayer.com',

    'http://appfront.growthsayer.jeffditoro.com',
    'https://appfront.growthsayer.jeffditoro.com',


    'https://gs-app-dev-dot-growthsayerdev.et.r.appspot.com',
    'http://gsapp-dev.jeffditoro.com',
    'https://gsapp-dev.jeffditoro.com',


    'http://app-dev.growthsayer.com',
    'https://app-dev.growthsayer.com',
    'http://admin-dev.growthsayer.com',
    'https://admin-dev.growthsayer.com',

    'http://app.growthsayer.com',
    'https://app.growthsayer.com',
    'http://admin.growthsayer.com',
    'https://admin.growthsayer.com',
    
    'https://gs-temp-app-dot-growthsayer-back-end.wl.r.appspot.com',
    'https://app-dev-dot-growthsayer-back-end.wl.r.appspot.com'

    

  ],
  credentials: true,
  methods: 'GET,HEAD,OPTIONS,PUT,PATCH,POST,DELETE',
  preflightContinue: false,
};

app.use(cors(corsOptions));

// parse requests of content-type - application/json
app.use(bodyParser.json());

// parse requests of content-type - application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({
  extended: true
}));

// for parsing multipart/form-data
//app.use(upload.array());

// database
//const db = require("./app/models");

// simple route
app.get("/", (req, res) => {
  /*
  res.json({
    message: "Welcome to Growthsayer."
  });
  */
  //res.redirect('https://documenter.getpostman.com/view/10049258/SzS7R6mC');
  res.redirect('https://app.growthsayer.com');
  
});



// routes
require('./app/routes')(app);

app.all('*', (req, res, next) => {
  res.status(404);
  res.json({
    error: 'The requested module could not be found on this API. Please reference the API Documentation: https://api.growthsayer.com ',
  });
});


// set port, listen for requests
const PORT = process.env.PORT || 8081;
app.listen(PORT, () => {
  //console.log(`Server is running on port ${PORT}.`);
  //logger.info`Server is running on port ${PORT}.`;
  /*
  logger.log({
    level: 'info',
    message: 'Hello distributed log files!'+PORT
  });
  */

  logger.info(`${process.env.SERVER_VERSION} - This Server is running on port : ${PORT} `);
  //logger.error('Some error');

});