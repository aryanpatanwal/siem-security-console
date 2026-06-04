require('dotenv').config();
const chokidar = require('chokidar');
const os = require('os');
const fs = require('fs');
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

const DEVICE_ID = getDeviceId();

console.log('DEVICE ID:', DEVICE_ID);

const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Log = require('./models/Log');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const auth = require('./middleware/auth');
const getWindowsEvents =
  require('./windowsLogs');

const app = express();

const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET;
const CLIENT_URL = process.env.CLIENT_URL;
const isWindows =
  process.platform === 'win32';

if (!MONGO_URI) {
  console.error('Missing MONGO_URI environment variable');
  process.exit(1);
}

if (!JWT_SECRET) {
  console.error('Missing JWT_SECRET environment variable');
  process.exit(1);
}

if (!CLIENT_URL) {
  console.error('Missing CLIENT_URL environment variable');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected');
  })
  .catch((err) => {
    console.log(err);
  });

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


app.get('/', (req, res) => {
    res.send('SIEM Backend Running');
});
app.get('/logs', auth, async (req, res) => {

  try {

    const hostname = os.hostname();

   const logs = await Log.find({
  deviceId: DEVICE_ID
})
.sort({ _id: -1 })
.limit(50);


    console.log('HOSTNAME:', os.hostname());
    console.log('LOG COUNT:', logs.length);
    console.log('REQUEST DEVICE:', DEVICE_ID);
console.log(
  logs.map(l => ({
    event: l.event,
    deviceId: l.deviceId
  }))
);
    res.json(logs);

  } catch (error) {

    res.status(500).json({
      error: error.message
    });

  }

});
app.get('/device', (req, res) => {

  res.json({
    deviceId: DEVICE_ID
  });

});
app.post('/register', async (req, res) => {

    try {

        const { username, email, password } = req.body;

        const existingUser =
          await User.findOne({
            email
          });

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

        const user = new User({
            username,
            email,
            password: hashedPassword
        });

        await user.save();

        res.json({ message: 'User registered successfully' });

    } catch (error) {

        res.status(500).json({ error: error.message });

    }
});
app.post('/login', async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: 'User not found'
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: 'Invalid credentials'
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            token,
            username: user.username
        });

    } catch (error) {

        res.status(500).json({ error: error.message });

    }
});
const logFile = '/var/log/auth.log';

let lastSize = 0;

function parseLogLine(line) {

  let severity = 'LOW';

  let event = 'System Activity';

  let user = extractUser(line);

  let ip = extractIP(line);

  const lowerLine =
    line.toLowerCase();

  if (
  lowerLine.includes('cron') &&
  lowerLine.includes('session opened')
) {
  return null;
}

  if (

  !lowerLine.includes('authentication failure') &&
  !lowerLine.includes('failed password') &&
  !lowerLine.includes('password check failed') &&
  !lowerLine.includes('maximum 3 incorrect authentication attempts') &&
  !lowerLine.includes('session opened') &&
  !lowerLine.includes('accepted password') &&
  !lowerLine.includes('invalid user') &&
  !lowerLine.includes('sudo')

) {

  return null;

}

  else if (

    lowerLine.includes('password check failed') ||
    lowerLine.includes('failed password') ||
    lowerLine.includes('incorrect password') ||
    lowerLine.includes('maximum 3 incorrect authentication attempts')

) {

    event =
      'Authentication Failure';

    severity = 'HIGH';

}

  else if (
    lowerLine.includes(
      'session opened'
    )
  ) {

    event = 'Session Opened';

    severity = 'LOW';

  }

  else if (

  lowerLine.includes('sudo') &&

  !lowerLine.includes('authentication failure') &&

  !lowerLine.includes('failed') &&

  !lowerLine.includes('incorrect authentication')

) {

    event =
      'Sudo Command Executed';

    severity = 'MEDIUM';

  }

  else if (
    lowerLine.includes(
      'invalid user'
    )
  ) {

    event =
      'Invalid User Attempt';

    severity = 'HIGH';

  }

  else if (
    lowerLine.includes(
      'accepted password'
    )
  ) {

    event =
      'Successful SSH Login';

    severity = 'LOW';

  }
  return {

  id: Date.now(),

  deviceId: DEVICE_ID,

  hostname: os.hostname(),

  event,

  severity,

  ip,

  user,

  rawLog: line,

  timestamp: new Date()

};

}

function extractIP(line) {

  const ipRegex =
    /(\d+\.\d+\.\d+\.\d+)/;

  const match =
    line.match(ipRegex);

  if (match) {
  return match[0];
}

if (
  line.includes('sudo') ||
  line.includes('pam_unix') ||
  line.includes('tty')
) {
  return '127.0.0.1';
}

return '127.0.0.1';

}

function extractUser(line) {

  const patterns = [

    /user \(([^)]+)\)/,
    /ruser=([a-zA-Z0-9_-]+)/,
    /user=([a-zA-Z0-9_-]+)/,
    /user ([a-zA-Z0-9_-]+)/,
    /for user ([a-zA-Z0-9_-]+)/,
    /for ([a-zA-Z0-9_-]+)/,
    /logname=([a-zA-Z0-9_-]+)/

  ];

  for (const pattern of patterns) {

    const match = line.match(pattern);

    if (
      match &&
      match[1] &&
      match[1] !== 'sudo' &&
      match[1] !== 'systemd'
    ) {

      return match[1];

    }

  }

  return 'unknown';

}

if (fs.existsSync(logFile)) {

  lastSize =
    fs.statSync(logFile).size;

}

chokidar.watch(logFile).on(
  'change',
  () => {

    const stats = fs.statSync(logFile);

    let start = lastSize;
    if (stats.size < lastSize) {
      start = 0;
    }

    const stream = fs.createReadStream(logFile, {
      start,
      end: stats.size
    });

    let newData = '';

    stream.on('data', (chunk) => {
      newData += chunk;
    });

    stream.on('end', async () => {

      const lines =
        newData
          .split('\n')
          .filter((line) => line);

      for (const line of lines) {

        const log =
          parseLogLine(line);

           if (!log) continue;

if (
  log.event === 'Authentication Failure'
) {

  const now = Date.now();

  const user = log.user;

  if (!failedAttempts[user]) {
    failedAttempts[user] = [];
  }

  failedAttempts[user].push(now);

  failedAttempts[user] =
    failedAttempts[user].filter(
      time => now - time < 15000
    );

  if (
    failedAttempts[user].length >= 3
  ) {

    const bruteForceLog = {

  id: Date.now(),

  deviceId: DEVICE_ID,

  hostname: os.hostname(),

  event: 'BRUTE FORCE DETECTED',

  severity: 'HIGH',

  ip: log.ip || '127.0.0.1',

  user,

  timestamp: new Date()

};

    const bruteLog =
      new Log(bruteForceLog);

    await bruteLog.save();

    io.emit(
      'newLog',
      bruteForceLog
    );

    failedAttempts[user] = [];

    continue;

  }

}


        const newLog =
          new Log(log);

        await newLog.save();
       

        io.emit('newLog', log);

      }

      lastSize = stats.size;

    });

  }
);
const PORT =
  process.env.PORT || 5000;

let lastEventTime = 0;
if (isWindows) {

  console.log(
    'Windows Event Monitoring Enabled'
  );

  setInterval(async () => {

    const events =
      await getWindowsEvents();


    for (const event of events) {

      const eventTime =
  Number(
    event.TimeCreated
      .match(/\d+/)[0]
  );

if (
  eventTime <= lastEventTime
) {
  continue;
}

lastEventTime =
  eventTime;
  let severity = 'LOW';

  if (event.Id === 4625) {
    severity = 'HIGH';
  }
  else if (
    event.Id === 5379 ||
    event.Id === 5061
  ) {
    severity = 'MEDIUM';
  }

  const eventNames = {
  4624: 'Login Success',
  4625: 'Login Failed',
  4634: 'User Logoff',
  4672: 'Privilege Esc',
  4798: 'Account Enum',
  4799: 'Group Enum',
  5061: 'Crypto Ops',
  5379: 'Credential Access'
};
const eventName =
  eventNames[event.Id] ||
  `Windows Event ${event.Id}`;

  const log = {

  id: Date.now(),

  deviceId: DEVICE_ID,

  hostname: os.hostname(),

  event: eventName,

  severity,

  ip: '127.0.0.1',

  user:
    event.Id === 4624 ||
    event.Id === 4625
      ? 'Administrator'
      : 'SYSTEM',

  timestamp: new Date()

};

      const newLog =
        new Log(log);

      await newLog.save();

      io.emit(
        'newLog',
        log
      );

    }

  }, 15000);

}
server.listen(PORT, () => {
  console.log(
    `Server running on port ${PORT}`
  );
});