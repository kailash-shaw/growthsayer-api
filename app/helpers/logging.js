const winston = require('winston');

// Imports the Google Cloud client library for Winston
const {LoggingWinston} = require('@google-cloud/logging-winston');

const loggingWinston = new LoggingWinston();


// Create a Winston logger that streams to Stackdriver Logging
// Logs will be written to: "projects/YOUR_PROJECT_ID/logs/winston_log"

logger = winston.createLogger({
  level: 'info',
  /*
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss',
    }),
    
    winston.format.colorize(),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
   
    winston.format.json()
  ),
  defaultMeta: { service: 'growthsayer api' },
  */
  transports: [
    new winston.transports.Console(),
    // Add Stackdriver Logging
    //loggingWinston,
    //loggingWinstons=new winston.transports.File({ filename: './logs/combined.log' })
  ],
});

if(process.env.SERVER_VERSION=="local")
{
  logger.add(new winston.transports.File({ filename: './logs/combined.log' }));
}
else
{  
  logger.add(new LoggingWinston());
}




module.exports=logger;
