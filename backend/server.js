require('dotenv').config();
require('./initDb');
const axios = require('axios');
const chokidar = require('chokidar');
const os = require('os');
const fs = require('fs');
const db =
  require('./db');
const { execSync } = require('child_process');
function getDeviceId() {

  try {

    if (process.platform === 'win32') {

      return execSync(
        'wmic csproduct get UUID'
      )
      .toString()
      .split('\n')[1]
      .trim();

    }

    return fs
      .readFileSync('/etc/machine-id', 'utf8')
      .trim();

  }

  catch {

    return os.hostname();

  }

}
function getLocalIP() {

  const interfaces =
    os.networkInterfaces();

  for (const name of Object.keys(interfaces)) {

    if (
      name.includes('vEthernet') ||
      name.includes('WSL')
    ) {
      continue;
    }

    for (const net of interfaces[name]) {

      if (
        net.family === 'IPv4' &&
        !net.internal
      ) {

        return net.address;

      }

    }

  }

  return 'Unknown';

}

const DEVICE_ID = getDeviceId();

console.log('DEVICE ID:', DEVICE_ID);

const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('./middleware/auth');

const app = express();

const JWT_SECRET = process.env.JWT_SECRET;
const CLIENT_URL = process.env.CLIENT_URL;
const PORT =
  process.env.PORT || 5000;



if (!JWT_SECRET) {
  console.error('Missing JWT_SECRET environment variable');
  process.exit(1);
}

if (!CLIENT_URL) {
  console.error('Missing CLIENT_URL environment variable');
  process.exit(1);
}


app.use(cors({
  origin: CLIENT_URL
}));
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: CLIENT_URL,
    }
});


const failedAttempts = {};
const successfulAttempts = {};
const compromiseTracker = {};
const sprayTracker = {};
const privilegeTracker = {};


app.get('/', (req, res) => {
    res.send('SIEM Backend Running');
});
app.get('/logs', auth, async (req, res) => {

  try {

    const hostname = os.hostname();

   const page =
  Number(req.query.page) || 1;

const limit = 50;

db.all(

  `
  SELECT *
  FROM logs
  ORDER BY timestamp DESC
  LIMIT ?
  OFFSET ?
  `,

  [

    limit,

    (page - 1) * limit

  ],

  (err, logs) => {

    if (err) {

      return res
        .status(500)
        .json({
          error: err.message
        });

    }

    db.get(

      `
      SELECT COUNT(*) as count
      FROM logs
      `,

      [],

      (err2, row) => {

        if (err2) {

          return res
            .status(500)
            .json({
              error:
                err2.message
            });

        }

        res.json({

          logs,

          totalPages:
            Math.ceil(
              row.count /
              limit
            )

        });

      }

    );

  }

);



  } catch (error) {

    res.status(500).json({
      error: error.message
    });

  }

});
app.get(
  '/export-logs',
  auth,
  (req, res) => {

    db.all(

      `
      SELECT *
      FROM logs
      ORDER BY timestamp DESC
      `,

      [],

      (err, logs) => {

        if (err) {

          return res.status(500).json({
            error: err.message
          });

        }

        res.json(logs);

      }

    );

  }
);
app.get(
  '/dashboard-stats',
  auth,
  async (req, res) => {

    db.all(
      `
      SELECT *
      FROM logs
      `,
      [],
      (err, logs) => {

        if (err) {

          return res
            .status(500)
            .json({
              error: err.message
            });

        }

        const criticalAlerts =
          logs.filter(
            log =>
              log.severity === 'HIGH'
          ).length;

        const totalEvents =
          logs.length;

        const suspiciousIPs =
          new Set(
            logs.map(
              log => log.ip
            )
          ).size;

        const failedLogins =
  logs.filter(
    log =>

      log.event === 'Authentication Failure' ||

      log.event === 'Login Failed' ||

      log.event === 'BRUTE FORCE DETECTED' ||

      log.event === 'PASSWORD SPRAYING DETECTED'

  ).length;

        res.json({

          criticalAlerts,

          totalEvents,

          suspiciousIPs,

          failedLogins

        });

      }

    );

  }
);
app.get(
  '/analytics-data',
  auth,
  (req, res) => {

    db.all(
      `
      SELECT *
      FROM logs
      `,
      [],
      (err, logs) => {

        if (err) {

          return res
            .status(500)
            .json({
              error: err.message
            });

        }

        const topIPs = {};

        logs.forEach(log => {

          topIPs[log.ip] =
            (topIPs[log.ip] || 0) + 1;

        });

        const sortedIPs =
          Object.entries(topIPs)
            .sort(
              (a, b) =>
                b[1] - a[1]
            )
            .slice(0, 5);

        const topUsers =
          Object.entries(

            logs.reduce(
              (acc, log) => {

                if (
                  log.severity === 'HIGH' &&
                  log.user
                ) {

                  acc[log.user] =
                    (acc[log.user] || 0) + 1;

                }

                return acc;

              },

              {}

            )

          )
          .sort(
            (a, b) =>
              b[1] - a[1]
          )
          .slice(0, 5);

        const topDevices =
          Object.entries(

            logs.reduce(
              (acc, log) => {

                if (
                  log.severity === 'HIGH' &&
                  log.hostname
                ) {

                  acc[log.hostname] =
                    (acc[log.hostname] || 0) + 1;

                }

                return acc;

              },

              {}

            )

          )
          .sort(
            (a, b) =>
              b[1] - a[1]
          )
          .slice(0, 5);

        const criticalIncidents =
          logs.filter(
            log =>
              log.severity === 'HIGH'
          ).length;

        const failedLogins =
          logs.filter(
            log =>
              log.event === 'Authentication Failure' ||
              log.event === 'Login Failed'
          ).length;

        const successfulLogins =
          logs.filter(
            log =>
              log.event === 'Successful Login'
          ).length;

        const uniqueAttackSources =
          new Set(
            logs.map(log => log.ip)
          ).size;

        res.json({

          topIPs: sortedIPs,

          topUsers,

          topDevices,

          criticalIncidents,

          failedLogins,

          successfulLogins,

          uniqueAttackSources

        });

      }

    );

  }
);
app.get(
  '/alerts-data',
  auth,
  (req, res) => {

    db.all(

      `
      SELECT *
      FROM logs
      WHERE severity = 'HIGH'
      ORDER BY timestamp DESC
      `,

      [],

      (err, alerts) => {

        if (err) {

          return res
            .status(500)
            .json({
              error: err.message
            });

        }

        res.json(alerts);

      }

    );

  }
);
app.get(
  '/devices',
  (req, res) => {

    db.all(

      `
      SELECT *
      FROM devices
      ORDER BY lastSeen DESC
      `,

      [],

      (err, devices) => {

        if (err) {

          return res
            .status(500)
            .json({
              error: err.message
            });

        }

        db.all(

          `
          SELECT *
          FROM logs
          `,

          [],

          (err2, logs) => {

            if (err2) {

              return res
                .status(500)
                .json({
                  error:
                    err2.message
                });

            }

            const enrichedDevices =

              devices.map(device => {

                const deviceLogs =

                  logs.filter(
                    log =>
                      log.deviceId ===
                      device.deviceId
                  );

                const lastLog =

                  deviceLogs.sort(
                    (a, b) =>
                      Number(
                        b.timestamp
                      ) -
                      Number(
                        a.timestamp
                      )
                  )[0];

                return {

                  ...device,

                  totalLogs:
                    deviceLogs.length,

                  lastEvent:
                    lastLog
                      ? lastLog.event
                      : 'None'

                };

              });

            res.json(
              enrichedDevices
            );

          }

        );

      }

    );

  }
);
app.post('/api/agent/logs', async (req, res) => {

  try {

    const log = req.body;
    

    db.run(

  `
  INSERT OR REPLACE INTO devices
  (
    deviceId,
    hostname,
    platform,
    ip,
    lastSeen
  )
  VALUES
  (?, ?, ?, ?, ?)
  `,

  [

    log.deviceId,

    log.hostname,

    log.platform,

    log.ip,

    new Date().toISOString()

  ]

);

  
  console.log(
  'INSERTING INTO SQLITE:',
  log.event
);
  db.run(

  `
  INSERT INTO logs
  (
    deviceId,
    hostname,
    platform,
    event,
    severity,
    user,
    ip,
    timestamp
  )
  VALUES
  (?, ?, ?, ?, ?, ?, ?, ?)
  `,

  [
    log.deviceId,
    log.hostname,
    log.platform,
    log.event,
    log.severity,
    log.user,
    log.ip,
    log.timestamp
  ]

);

io.emit(
  'newLog',
  log
);
    

    res.status(200).json({
      message: 'Log received'
    });

  }

  catch (err) {

    console.error(err);

    res.status(500).json({
      message: 'Failed'
    });

  }

});
app.post('/register', async (req, res) => {

  try {

    const {
      username,
      email,
      password
    } = req.body;

    db.get(

      `
      SELECT *
      FROM users
      WHERE email = ?
      `,

      [email],

      async (err, existingUser) => {

        if (err) {

          return res.status(500).json({
            error: err.message
          });

        }

        if (existingUser) {

          return res.status(400).json({
            message:
              'Email already exists'
          });

        }

        const hashedPassword =
          await bcrypt.hash(
            password,
            10
          );

        db.run(

          `
          INSERT INTO users
          (
            username,
            email,
            password
          )
          VALUES
          (?, ?, ?)
          `,

          [

            username,

            email,

            hashedPassword

          ],

          (insertErr) => {

            if (insertErr) {

              return res
                .status(500)
                .json({
                  error:
                    insertErr.message
                });

            }

            res.json({

              message:
                'User registered successfully'

            });

          }

        );

      }

    );

  }

  catch (error) {

    res.status(500).json({
      error: error.message
    });

  }

});
app.post('/login', async (req, res) => {

  try {

    const { email, password } = req.body;

    db.get(

      `
      SELECT *
      FROM users
      WHERE email = ?
      `,

      [email],

      async (err, user) => {

        if (err) {

          return res.status(500).json({
            error: err.message
          });

        }

        if (!user) {

          return res.status(400).json({
            message: 'User not found'
          });

        }

        const isMatch =
          await bcrypt.compare(
            password,
            user.password
          );

        if (!isMatch) {

          return res.status(400).json({
            message:
              'Invalid credentials'
          });

        }

        const token = jwt.sign(

          {
            userId: user.id
          },

          JWT_SECRET,

          {
            expiresIn: '1d'
          }

        );

        res.json({

          token,

          username:
            user.username

        });

      }

    );

  }

  catch (error) {

    res.status(500).json({
      error: error.message
    });

  }

});


// setInterval(() => {

//   const cutoff =
//     Date.now() -
//     (30 * 24 * 60 * 60 * 1000);

//   db.run(

//     `
//     DELETE FROM logs
//     WHERE CAST(timestamp AS INTEGER) < ?
//     `,

//     [cutoff],

//     (err) => {

//       if (err) {

//         console.error(
//           'Retention Error:',
//           err
//         );

//       } else {

//         console.log(
//           'Old logs removed'
//         );

//       }

//     }

//   );

// }, 3600000);

const cutoff =
  Date.now() -
  (30 * 24 * 60 * 60 * 1000);

// db.run(

//   `
//   DELETE FROM logs
//   WHERE CAST(timestamp AS INTEGER) < ?
//   `,

//   [cutoff]

// );
app.post(
  '/api/agent/heartbeat',
  (req, res) => {

    const {
      deviceId,
      hostname,
      platform,
      ip,
      lastSeen
    } = req.body;

    db.run(

      `
      INSERT OR REPLACE INTO devices
      (
        deviceId,
        hostname,
        platform,
        ip,
        lastSeen
      )
      VALUES
      (?, ?, ?, ?, ?)
      `,

      [
        deviceId,
        hostname,
        platform,
        ip,
        lastSeen
      ]

    );
    io.emit(
  'heartbeat',
  {
    deviceId,
    lastSeen
  }
);

    res.json({
      success: true
    });

  }
);
server.listen(PORT, () => {
  console.log(
    `Server running on port ${PORT}`
  );
});