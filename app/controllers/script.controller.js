const path = require("path")
const Fs = require('fs');
const CsvReadableStream = require('csv-reader');


const db = require("../models");
const Meta = db.Meta;
const Taxonomy = db.Taxonomy;
const Class = db.Class;
const ClassDetail = db.ClassDetail;

const Op = db.Sequelize.Op;

const orgConnection = require("../models/org_models");

const {
  randomString,
  zeroPad,
  capitalize
} = require("../helpers/crypto.helper");

const {
  getOrgPubKey,
  getClassMetaId,
  getClassMetaIdFromTaxonomy,
  getClassId,
  getClassDetailsById,
  getClassMetaName,
  getOrgMeta
} = require("../helpers/user.helper");

exports.treezClassImport = async (req, res) => {

  /*
  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }
  const Class = orgConnection(org.db_name).orgClass;
  */
  const api_id = "2"; // for treez
  filePath = path.join(__dirname, '../../uploads/script/treez_import/categories.csv');
  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {


      csvData.push({
        h1: row[2],
        h2: row[3],
        h3: row[4]
      });


      //console.log('A row arrived: ', row[0]);

      // step 1: creation of meta
      /*
      h1=row[2];
      h2=row[3];
      h3=row[4];

      meta_h1_id=0;
      meta_h2_id=0;
      meta_h3_id=0

     h1Class=await getClassMetaId(row[2],'h1');
     

     if(!h1Class)
     {
        Meta.create({
          meta_name: row[2],
          meta_type:"h1",
          status_id:"1"
        }).then(async loc => {
          
        }).catch(err => {
          console.log('h1 creation  error:' + err);
        });
     }

     */

      /*
       await Meta.findOrCreate({
         where: {
           meta_name: row[2],
           meta_type:"h1",
           status_id:"1"
         }
       }).then((result) => {
         if (result) {
           console.log(result.id)
          //h1_id = result.id
         }
       }).catch((err) => {
         console.log('h1 find error:' + err);
       });
       */
      //console.log('meta id:' +  h1_id);

      /*
      if(meta_h1_id==0)
      {
       await Meta.create({
          meta_name: row[2],
          meta_type:"h1",
          status_id:"1"
        }).then(async loc => {
          
        }).catch(err => {
          console.log('h1 creation  error:' + err);
        });
   
      }
      */


      /*
      Class.create({
        api_id: api_id,
        masking_id: row[0],
        organization_id: org.id,
        h1: row[2],
        h2: row[3],
        h3: row[4],
        status_id: '1'
      }).then(async loc => {
        
      }).catch(err => {
        res.status(200).send({
          "errors": [{
            "msg": err.message
          }]
        });
      });
    }).on('end', function (data) {
      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've created the class successfully."
        }]
      });
    });

    */
    }).on('end', function (data) {

      /* start for insert to the meta */

      // h1 insert
      const unique_h1 = [...new Set(csvData.map(item => item.h1))];

      //console.log(unique_h1)
      unique_h1.map(async (h1, index) => {
        await Meta.count({
          where: {
            meta_name: h1,
            meta_type: "h1",
            status_id: "1"
          }
        }).then(count => {
          //resolve(count);
          if (count == 0) {
            Meta.create({
              meta_name: h1,
              meta_type: "h1",
              status_id: "1"
            }).then(async loc => {
              //let h1Class=await getClassMetaId(csv.h1,'h1');
            }).catch(err => {
              console.log('h1 creation  error:' + err);
            });
          }
        }).catch(err => {
          reject(new Error('Server Error'));
        });

      });

      // h2 insert
      const unique_h2 = [...new Set(csvData.map(item => item.h2))];

      //console.log(unique_h2)
      unique_h2.map(async (h2, index) => {
        await Meta.count({
          where: {
            meta_name: h2,
            meta_type: "h2",
            status_id: "1"
          }
        }).then(count => {
          //resolve(count);
          if (count == 0) {
            Meta.create({
              meta_name: h2,
              meta_type: "h2",
              status_id: "1"
            }).then(async loc => {
              //let h1Class=await getClassMetaId(csv.h1,'h1');
            }).catch(err => {
              console.log('h2 creation  error:' + err);
            });
          }
        }).catch(err => {
          reject(new Error('Server Error'));
        });

      });

      // h3 insert
      const unique_h3 = [...new Set(csvData.map(item => item.h3))];

      //console.log(unique_h3)
      unique_h3.map(async (h3, index) => {
        await Meta.count({
          where: {
            meta_name: h3,
            meta_type: "h3",
            status_id: "1"
          }
        }).then(count => {
          //resolve(count);
          if (count == 0) {
            Meta.create({
              meta_name: h3,
              meta_type: "h3",
              status_id: "1"
            }).then(async loc => {
              //let h1Class=await getClassMetaId(csv.h1,'h1');
            }).catch(err => {
              console.log('h3 creation  error:' + err);
            });
          }
        }).catch(err => {
          reject(new Error('Server Error'));
        });

      });

      /* end for insert to the meta */

      /* start for insert to the taxonomy */


      // h1 insert
      unique_h1.map(async (h1, index) => {


        await getClassMetaId(h1, 'h1').then(async response => {
          //console.log(h1+' '+response.id)
          await Taxonomy.count({
              where: {
                tag_name: h1,
                tag_type: "h1",
                api_id: api_id,
                status_id: "1"
              }
            }).then(count => {
              if (count == 0) {
                Taxonomy.create({
                  meta_id: response.id,
                  tag_name: h1,
                  parent_id: "0",
                  tag_type: "h1",
                  api_id: api_id,
                  status_id: "1"
                }).then(async loc => {

                }).catch(err => {
                  console.log('h1 creation  error:' + err);
                  //reject(new Error('Server Error'));
                });
              }

            })
            .catch(err => {
              reject(new Error('Server Error'));
            });

        });

      })


      // h2 insert
      unique_h2.map(async (h2, index) => {


        await getClassMetaId(h2, 'h2').then(async response => {

          await Taxonomy.count({
              where: {
                tag_name: h2,
                tag_type: "h2",
                api_id: api_id,
                status_id: "1"
              }
            }).then(count => {
              if (count == 0) {
                Taxonomy.create({
                  meta_id: response.id,
                  tag_name: h2,
                  parent_id: "0",
                  tag_type: "h2",
                  api_id: api_id,
                  status_id: "1"
                }).then(async loc => {

                }).catch(err => {
                  console.log('h2 creation  error:' + err);
                  //reject(new Error('Server Error'));
                });
              }

            })
            .catch(err => {
              reject(new Error('Server Error'));
            });

        });

      })



      // h3 insert
      unique_h3.map(async (h3, index) => {


        await getClassMetaId(h3, 'h3').then(async response => {

          await Taxonomy.count({
              where: {
                tag_name: h3,
                tag_type: "h3",
                api_id: api_id,
                status_id: "1"
              }
            }).then(count => {
              if (count == 0) {
                Taxonomy.create({
                  meta_id: response.id,
                  tag_name: h3,
                  parent_id: "0",
                  tag_type: "h3",
                  api_id: api_id,
                  status_id: "1"
                }).then(async loc => {

                }).catch(err => {
                  console.log('h3 creation  error:' + err);
                  //reject(new Error('Server Error'));
                });
              }

            })
            .catch(err => {
              reject(new Error('Server Error'));
            });

        });

      })



      /* end for insert to the taxonomy */


      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the meta and taxonomy successfully."
        }]
      });
    });
}

exports.metaImport = async (req, res) => {

  filePath = path.join(__dirname, '../../uploads/script/treez_import/categories.csv');

  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {


      csvData.push({
        h1: row[2],
        h2: row[3],
        h3: row[4]
      });

    }).on('end', function (data) {

      const unique_h1 = [...new Set(csvData.map(item => item.h1))];
      const unique_h2 = [...new Set(csvData.map(item => item.h2))];
      const unique_h3 = [...new Set(csvData.map(item => item.h3))];

      final_meta = unique_h1.concat(unique_h2)
      final_meta = final_meta.concat(unique_h3)

      meta_unique = [...new Set(final_meta)];

      //console.log(meta_unique)

      meta_unique.map(async (meta_name, index) => {
        console.log(meta_name);

        await Meta.count({
          where: {
            meta_name: meta_name,
            status_id: "1"
          }
        }).then(count => {
          //resolve(count);
          if (count == 0) {
            Meta.create({
              meta_name: meta_name,
              status_id: "1"
            }).then(async loc => {
              //let h1Class=await getClassMetaId(csv.h1,'h1');
              let masking_id = `${zeroPad(loc.id,4)}`;

              await Meta.update({
                masking_id: masking_id
              }, {
                where: {
                  id: loc.id
                }
              })

            }).catch(err => {
              console.log('meta name creation  error:' + err);
            });
          }
        }).catch(err => {
          //reject(new Error('Server Error'));
          console.log('meta name count  error:' + err);
        });


      });


      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the meta successfully."
        }]
      });
    });

}

exports.readymadeMetaImport = async (req, res) => {

  filePath = path.join(__dirname, '../../uploads/script/treez_import/ready_made_meta.csv');

  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {


      csvData.push({
        meta_name: row[1],
        masking_id: row[2]
      });

    }).on('end', function (data) {



      //console.log(meta_unique)

      csvData.map(async (meta, index) => {

        //console.log(meta.masking_id +' ----- '+meta.meta_name)

        await Meta.count({
          where: {
            meta_name: meta.meta_name,
            status_id: "1"

          }
        }).then(count => {
          //resolve(count);
          if (count == 0) {

            let masking_id = `${zeroPad(meta.masking_id,4)}`;
            Meta.create({
              meta_name: meta.meta_name,
              masking_id: masking_id,
              status_id: "1"
            }).then(async loc => {




            }).catch(err => {
              console.log('meta name creation  error:' + err);
            });
          }
        }).catch(err => {
          //reject(new Error('Server Error'));
          console.log('meta name count  error:' + err);
        });


      });


      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the meta successfully."
        }]
      });
    });

}

exports.taxonomyImport = async (req, res) => {

  //filePath = path.join(__dirname, '../../uploads/script/treez_import/categories.csv');
  filePath = path.join(__dirname, '../../uploads/script/treez_import/globalcategories.csv');

  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');

  const api_id = "2"; // for treez

  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {


      csvData.push({
        h1: row[0],
        h2: row[1],
        h3: row[2]
      });

    }).on('end', function (data) {

      const unique_h1 = [...new Set(csvData.map(item => item.h1))];
      const unique_h2 = [...new Set(csvData.map(item => item.h2))];
      const unique_h3 = [...new Set(csvData.map(item => item.h3))];

      final_meta = unique_h1.concat(unique_h2)
      final_meta = final_meta.concat(unique_h3)

      meta_unique = [...new Set(final_meta)];

      //console.log(meta_unique)

      meta_unique.map(async (meta_name, index) => {
        // console.log(meta_name);


        //meta_name=capitalize(meta_name);
        await getClassMetaId(meta_name).then(async response => {

          if (response) {
            Taxonomy.count({
                where: {
                  tag_name: meta_name,
                  status_id: "1"
                }
              }).then(count => {
                if (count == 0) {
                  Taxonomy.create({
                    meta_id: response.id,
                    tag_name: meta_name,
                    api_id: api_id,
                    status_id: "1"
                  }).then(async loc => {

                  }).catch(err => {
                    console.log('tag creation  error:' + err);
                    //reject(new Error('Server Error'));
                  });
                }


              })
              .catch(err => {
                // reject(new Error('Server Error'));
              });

          }


        });



      });


      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the taxenomy successfully."
        }]
      });
    });

}

exports.treezClassDetailsImport = async (req, res) => {

  const api_id = "2"; // for treez
  //filePath = path.join(__dirname, '../../uploads/script/treez_import/categories.csv');
  filePath = path.join(__dirname, '../../uploads/script/treez_import/globalcategories_new.csv');
  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {


      csvData.push({
        // classId: row[0],
        h1: row[0],
        h2: row[1],
        h3: row[2]
      });

    }).on('end', async function (data) {

      //unique_class=await [...new Set(csvData.map(item => [item.classId, item.h1, item.h2, item.h3]))];


      csvData.map(async v => {


        await getClassMetaIdFromTaxonomy(v.h1, "h1").then(async response1 => {

          await getClassMetaIdFromTaxonomy(v.h2, "h2").then(async response2 => {


            await getClassMetaIdFromTaxonomy(v.h3, "h3").then(async response3 => {

              if (response1 != null && response2 != null && response3 != null) {
                //console.log(response3.dataValues.meta);

                //masking_id = `CLS${response1.dataValues.meta.dataValues.masking_id}${response2.dataValues.meta.dataValues.masking_id}${response3.dataValues.meta.dataValues.masking_id}`

                masking_id = `CLS${response1.masking_id}${response2.masking_id}${response3.masking_id}`



                // console.log(`${v.h1}: ${response1.dataValues.meta_id} ${v.h2}: ${response2.dataValues.meta_id} ${v.h3}: ${response3.dataValues.meta_id}`)



                /*
               Class.count({
                where: {
                  masking_id: masking_id,
                  status_id: "1"
                }
            }).then(async count => {
              if(count==0)
              {*/



                Class.create({
                  masking_id: masking_id,
                  //old_masking_id:v.classId,
                  status_id: "1"
                }).then(async loc => {
                  class_id = loc.id;

                  // insert h1
                  ClassDetail.create({
                    class_id: class_id,
                    meta_id: response1.id,
                    meta_type: 'h1'
                  }).then(async loc => {

                  }).catch(err => {
                    console.log('h1 creation  error:' + err);
                    //reject(new Error('Server Error'));
                  });


                  // insert h2
                  ClassDetail.create({
                    class_id: class_id,
                    meta_id: response2.id,
                    meta_type: 'h2'
                  }).then(async loc => {

                  }).catch(err => {
                    console.log('h2 creation  error:' + err);
                    //reject(new Error('Server Error'));
                  });

                  // insert h3
                  ClassDetail.create({
                    class_id: class_id,
                    meta_id: response3.id,
                    meta_type: 'h3'
                  }).then(async loc => {

                  }).catch(err => {
                    console.log('h3 creation  error:' + err);
                    //reject(new Error('Server Error'));
                  });



                }).catch(err => {
                  console.log('class creation  error:' + err);
                  //reject(new Error('Server Error'));
                });



              }


              /*   
                
            }
    
            })
          .catch(err => {
             // reject(new Error('Server Error'));
          });
          */





            })

          })

        })

        //}

      })






      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the class detials successfully."
        }]
      });

    });

}

exports.orgClassDetailsImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }


  const {
    orgClass,
    orgClassDetail,
    sequelize
  } = orgConnection(org.db_name);

  filePath = path.join(__dirname, '../../uploads/script/treez_import/local_class.csv');
  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {


      csvData.push({
        // classId: row[0],
        class_id: row[0],
        
      });

    }).on('end', async function (data) {

      var unique = csvData.filter((value, index, self) => {
        return self.indexOf(value) === index;
      });

      // console.log('unique', unique);
      unique.map(async (data) => {

        await getClassId(data.class_id).then(async response1 => {
         
              if(response1!=null)
              {
                
                console.log(`${data.class_id} - ${response1.id}` )

                // insert local class          

                orgClass.findOne({
                  where: {
                    id:response1.id
                  }
              }).then(result => {
                if(result==null)
                {
                  orgClass.create({
                    id:response1.id,
                    masking_id: response1.masking_id,
                    status_id: "1"
                  })
                }

              })

                await getClassDetailsById(response1.id).then(async response2 => {
                  if(response2!=null)
                  {
                    //console.log(response2)
                    response2.map((data)=> {

                     console.log(`${data.id} - ${data.class_id}`)

                      // insert local class details
                      orgClassDetail.findOne({
                        where: {
                          id:data.id
                        }
                    }).then(result => {
                        if(result==null)
                        {
                          orgClassDetail.create({
                            id:data.id,
                            class_id:data.class_id,
                            meta_id:data.meta_id,
                            local_meta_id:data.meta_id,
                            meta_type:data.meta_type
    
                          })

                        }
                    })

                      


                    })

                  }

                })
                
              }

        })

        

       

      })

      res.status(200).send({
        "success": [{
          "msg": "You've imported the class on local organization successfully."
        }]
      });


    })



}

exports.orgMetaImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }


  const {
    orgClass,
    orgClassDetail,
    orgMeta,
    sequelize
  } = orgConnection(org.db_name);

  
      orgClassDetail.findAll({
        attributes: [[sequelize.fn('DISTINCT', sequelize.col('local_meta_id')), 'local_meta_id']]
        
    }).then(result => {
        result.map(async (data)=>{
          console.log(data.local_meta_id)
          await getClassMetaName(data.local_meta_id).then(response => {
            if(response!=null)
            {
              //console.log(response.meta_name)

              orgMeta.findOne({
                where: {
                  id:data.local_meta_id
                }
            }).then(result => {
                if(result==null)
                {
                  orgMeta.create({
                    id:data.local_meta_id,
                    meta_name:response.meta_name
                  })

                }
            })
            
            }
          })
        })
    })


res.status(200).send({
  "success": [{
    "msg": "You've imported the meta on local organization successfully."
  }]
});

}

exports.orgExternalMetaImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }


  const {
    orgClass,
    orgClassDetail,
    orgMeta,
    sequelize
  } = orgConnection(org.db_name);

  
  filePath = path.join(__dirname, '../../uploads/script/treez_import/local_class.csv');
  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {

      /*
      csvData.push({
        // classId: row[0],
        class_id: row[0],
        
      });
      */

      

      //console.log(row[0])
      let class_name=row[0];

      let h1_tag=row[1];
      let h2_tag=row[2];
      let h3_tag=row[3];

      let ext_h1_tag=row[4];
      let ext_h2_tag=row[5];
      let ext_h3_tag=row[6];

      

     
        await getClassId(class_name).then(async response1 => {
         
          if(response1!=null)
          {

            if(ext_h2_tag!="")
            {
            await orgClassDetail.findOne({
              where: {
                class_id:response1.id,
                meta_type:"h2"
              }
          }).then(async result => {
              if(result!=null)
              {
                console.log(class_name + '---------' + response1.id + '--------' + ext_h2_tag + '---------' + result.id)

                await getOrgMeta(org.db_name,ext_h2_tag).then(async response =>{
                  orgClassDetail.update({
                    local_meta_id: response
                  },
                  {
                    where: {id: result.id}
                  }
                  )
                })


              }
            })
          }

            if(ext_h3_tag!="")
            {
            await orgClassDetail.findOne({
              where: {
                class_id:response1.id,
                meta_type:"h3"
              }
          }).then(async result => {
              if(result!=null)
              {
                console.log(class_name + '---------' + response1.id + '--------' + ext_h3_tag + '---------' + result.id)

                await getOrgMeta(org.db_name,ext_h3_tag).then(async response =>{
                  orgClassDetail.update({
                    local_meta_id: response
                  },
                  {
                    where: {id: result.id}
                  }
                  )
                })


              }
            })
          }

              
          }

        })
      

    })

res.status(200).send({
  "success": [{
    "msg": "You've imported the meta on local organization successfully."
  }]
});

}

exports.treezLocationImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }
  const LOC = orgConnection(org.db_name).organizationLocation;

  filePath = path.join(__dirname, '../../uploads/script/treez_import/locations.csv');

  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {
      //console.log('A row arrived: ', row[0]);

      await LOC.create({

        organization_id: org.id,
        public_id: randomString(10),
        masking_id: row[0],
        address: row[6],
        city: row[8],
        state: row[9],
        zip_code: row[10],
        country_id: 231,
        is_primary: '0',
        status_id: '1'
      }).then(async loc => {
        /*
        res.status(200).send({
          "success": [{
            "msg": "You've created the location successfully."
          }]
        });
        */
      }).catch(err => {
        res.status(200).send({
          "errors": [{
            "msg": err.message
          }]
        });
      });
    }).on('end', function (data) {
      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the locations successfully."
        }]
      });
    });
};

exports.treezDistributorsImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }
  const Distributor = orgConnection(org.db_name).orgDistributor;

  filePath = path.join(__dirname, '../../uploads/script/treez_import/distributors.csv');

  let inputStream = Fs.createReadStream(filePath, 'utf8');
  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {
      //console.log('A row arrived: ', row[0]);

      await Distributor.create({
        //"public_id": randomString(10),
        "organization_id": org.id,
        "masking_id": row[0],
        "distributor_name": row[1],
        /* "website": row[2],
         "address": row[3],
         "address2": row[4],
         "city": row[5],
         "state": row[6],
         "zip": row[7],
         "contact_name": row[8],
         "email": row[9],
         "phone_number": row[10],*/
        "status_id": "1"
      }).then(async loc => {
        /*
        res.status(200).send({
          "success": [{
            "msg": "You've created the location successfully."
          }]
        });
        */
      }).catch(err => {
        res.status(200).send({
          "errors": [{
            "msg": err.message
          }]
        });
      });
    }).on('end', function (data) {
      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the distributors successfully."
        }]
      });
    });
};

exports.treezBrandsImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }
  const Brand = orgConnection(org.db_name).orgBrand;

  let filePath = path.join(__dirname, '../../uploads/script/treez_import/skus.csv');

  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');

  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {
      await csvData.push(row[2]);
    }).on('end', async function (data) {

      var unique = csvData.filter((value, index, self) => {
        return self.indexOf(value) === index;
      });

      // console.log('unique', unique);
      unique.map(async (data) => {
        await Brand.findOne({
          where: {
            "brand_name": data,
            "status_id": "1"
          }
        }).then(async (result) => {
          if (!result) {
            await Brand.create({
              "brand_name": data,
              "status_id": "1"
            }).then((result) => {
              //
            }).catch((err) => {
              console.log(`New brand insert error : ${err.message}`)
            });
          }
        }).catch((err) => {
          console.log(`Old brand search error : ${err.message}`)
        });

      });

      console.log('No more rows!', data);
      res.status(200).send({
        "success": [{
          "msg": "You've imported the distributors successfully."
        }]
      });
    });
};


exports.treezProductsImport = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization public id.'
      }]
    });
    return;
  }

  /*const Product = orgConnection(org.db_name).orgProduct;
  const Distributor = orgConnection(org.db_name).orgDistributor;
  const Class = orgConnection(org.db_name).orgClass;
  const Brand = orgConnection(org.db_name).orgBrand;*/

  const {
    orgBrand,
    // orgClass,
    orgDistributor,
    orgProduct
  } = orgConnection(org.db_name);

  let filePath = path.join(__dirname, '../../uploads/script/treez_import/skus.csv');

  let csvData = [];
  let inputStream = Fs.createReadStream(filePath, 'utf8');

  inputStream
    .pipe(new CsvReadableStream({
      parseNumbers: true,
      parseBooleans: true,
      trim: true,
      skipHeader: true
    }))
    .on('data', async function (row) {
      await csvData.push({
        masking_id: row[5],
        class_id: row[6],
        distributor_id: row[7],
        brand_id: row[2],
        product_name: row[3],
        status_id: '1',
      });
    }).on('end', async function (data) {
      let new_entry = [];
      let duplicate_masking_id = [];
      csvData.map(async (csv, index) => {
        /***:- Find distributor id -:****/
        await orgDistributor.findOne({
          where: {
            masking_id: csv.distributor_id
          }
        }).then((result) => {
          if (result) {
            csv.distributor_id = result.id
          } else {
            csv.distributor_id = 0;
          }
        }).catch((err) => {
          console.log('distributor id find error:' + err);
        });
        /***:- Find brand id -:****/
        await orgBrand.findOne({
          where: {
            brand_name: csv.brand_id
          }
        }).then((result) => {
          if (result) {
            csv.brand_id = result.id;
          } else {
            csv.brand_id = 0;
          }
        }).catch((err) => {
          console.log('brand id find error:' + err);
        });
        /***:- Find class id -:****/
        await Class.findOne({
          where: {
            masking_id: csv.class_id
          }
        }).then((result) => {
          if (result) {
            csv.class_id = result.id;
          } else {
            csv.class_id = 0;
          }
        }).catch((err) => {
          console.log('class id find error:' + err);
        });


        /***:- Insert new product -:****/
        await orgProduct.findOne({
          where: {
            "masking_id": csv.masking_id,
            "status_id": "1"
          }
        }).then(async (result) => {
          if (!result) {
            await orgProduct.create(csv).then((result) => {
              if (result) {
                console.log('new inserted product id : ' + result.id)
              }
            }).catch((err) => {
              console.log('new product insertion error :' + err);
            });

            new_entry.push(csv);
          } else {
            duplicate_masking_id.push(csv);
          }
        });
      });

      console.log('No more rows!');
      res.status(200).send({
        "success": [{
          "msg": "You've imported the products successfully."
          // newEntry: new_entry,
          // duplicate: duplicate_masking_id
        }]
      });
    });
};

exports.forecastTable = async (req, res) => {

  let org = await getOrgPubKey(req.body.org_public_id);

  if (!org) {
    res.status(200).json({
      errors: [{
        msg: 'Please provide valid organization a public id.'
      }]
    });
    return;
  }

  /*const Product = orgConnection(org.db_name).orgProduct;
  const Distributor = orgConnection(org.db_name).orgDistributor;
  const Class = orgConnection(org.db_name).orgClass;
  const Brand = orgConnection(org.db_name).orgBrand;*/

  const {
    orgBrand,
    // orgClass,
    orgDistributor,
    orgProduct
  } = orgConnection(org.db_name);

  table_value={
    "row":["Unit Sales", "Sales $", "On Hand", "Receipts", "Week of Supply"]

  }

  res.status(200).send(table_value);
};