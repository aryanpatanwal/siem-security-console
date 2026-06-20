const db = require('./db');

db.serialize(() => {

  db.run(`

    CREATE TABLE IF NOT EXISTS logs (

      id INTEGER
      PRIMARY KEY AUTOINCREMENT,

      deviceId TEXT,

      hostname TEXT,

      platform TEXT,

      event TEXT,

      severity TEXT,

      user TEXT,

      ip TEXT,

      timestamp TEXT

    )

  `);
  db.run(`

  CREATE TABLE IF NOT EXISTS devices (

    deviceId TEXT PRIMARY KEY,

    hostname TEXT,

    platform TEXT,

    ip TEXT,

    lastSeen TEXT

  )

`);
db.run(`

  CREATE TABLE IF NOT EXISTS users (

    id INTEGER
    PRIMARY KEY AUTOINCREMENT,

    username TEXT,

    email TEXT UNIQUE,

    password TEXT

  )

`);

});