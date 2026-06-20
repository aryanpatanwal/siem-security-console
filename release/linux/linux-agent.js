
const axios =
  require('axios');


const chokidar =
  require('chokidar');
  const fs = require('fs');

const config =
  JSON.parse(
    fs.readFileSync(
      './config.json',
      'utf8'
    )
  );

const SERVER_URL =
  config.serverUrl;

const os = require('os');

function getDeviceId() {

  try {

    return fs
      .readFileSync(
        '/etc/machine-id',
        'utf8'
      )
      .trim();

  }

  catch {

    return os.hostname();

  }

}

const DEVICE_ID = getDeviceId();

console.log('DEVICE ID:', DEVICE_ID);
const failedAttempts = {};
const sprayTracker = {};
const compromiseTracker = {};
const privilegeTracker = {};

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

  platform: 'Linux',

  event,

  severity,

  ip: ip === '127.0.0.1'
  ? getLocalIP()
  : ip,

  user,

  rawLog: line,

  timestamp: new Date()

};

}

function getLocalIP() {

  const interfaces =
    os.networkInterfaces();

  for (const name of Object.keys(interfaces)) {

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

  const ip = log.ip;

if (!sprayTracker[ip]) {

  sprayTracker[ip] = {
    users: new Set(),
    timestamps: []
  };

}

sprayTracker[ip].users.add(user);

sprayTracker[ip].timestamps.push(now);

sprayTracker[ip].timestamps =
  sprayTracker[ip].timestamps.filter(
    time => now - time < 300000
  );

if (

  sprayTracker[ip].users.size >= 5 &&

  sprayTracker[ip].timestamps.length >= 10

) {

  const sprayLog = {

    id: Date.now(),

    deviceId: DEVICE_ID,

    hostname: os.hostname(),

    platform: 'Linux',

    event:
      'PASSWORD SPRAYING DETECTED',

    severity: 'HIGH',

    ip,

    user: 'MULTIPLE USERS',

    timestamp: new Date()

  };

  try {

    await axios.post(
      `${SERVER_URL}/api/agent/logs`,
      sprayLog
    );

  }

  catch {}

  sprayTracker[ip] = {
    users: new Set(),
    timestamps: []
  };

}

  if (!failedAttempts[user]) {
    failedAttempts[user] = [];
  }

  failedAttempts[user].push(now);

  failedAttempts[user] =
    failedAttempts[user].filter(
      time => now - time < 60000
    );

  if (
    failedAttempts[user].length >= 10
  ) {

    const bruteForceLog = {

  id: Date.now(),

  deviceId: DEVICE_ID,

  hostname: os.hostname(),

  platform: 'Linux',

  event: 'BRUTE FORCE DETECTED',

  severity: 'HIGH',

  ip: ip === '127.0.0.1'
  ? getLocalIP()
  : ip,

  user,

  timestamp: new Date()

};

    await axios.post(
  `${SERVER_URL}/api/agent/logs`,
  bruteForceLog
);

    failedAttempts[user] = [];

    continue;

  }

}
console.log(
  'SENDING:',
  log.event
);
if (
  log.event ===
  'Authentication Failure'
) {

  const user = log.user;

  const now = Date.now();

  if (!compromiseTracker[user]) {

    compromiseTracker[user] = [];

  }

  compromiseTracker[user].push(now);

  compromiseTracker[user] =
    compromiseTracker[user].filter(
      time => now - time < 300000
    );

}
try {

  if (
  log.event ===
  'Successful SSH Login'
) {

  const user = log.user;
  privilegeTracker[user] = {
  loggedIn: true,
  time: Date.now()
};

  const attempts =
    compromiseTracker[user] || [];

  if (
    attempts.length >= 5
  ) {

    const compromiseLog = {

      id: Date.now(),

      deviceId: DEVICE_ID,

      hostname: os.hostname(),

      platform: 'Linux',

      event:
        'POSSIBLE ACCOUNT COMPROMISE',

      severity: 'HIGH',

      ip: log.ip,

      user,

      timestamp: new Date()

    };

    try {

      await axios.post(
        `${SERVER_URL}/api/agent/logs`,
        compromiseLog
      );

    }

    catch {}

    compromiseTracker[user] = [];

  }

}
if (
  log.event ===
  'Sudo Command Executed'
) {

  const user = log.user;

  const record =
    privilegeTracker[user];

  if (

    record &&

    record.loggedIn &&

    Date.now() - record.time
      < 300000

  ) {

    const escalationLog = {

      id: Date.now(),

      deviceId: DEVICE_ID,

      hostname: os.hostname(),

      platform: 'Linux',

      event:
        'PRIVILEGE ESCALATION CHAIN',

      severity: 'HIGH',

      ip: log.ip,

      user,

      timestamp: new Date()

    };

    try {

      await axios.post(
        `${SERVER_URL}/api/agent/logs`,
        escalationLog
      );

    }

    catch {}

    delete privilegeTracker[user];

  }

}

  await axios.post(
    `${SERVER_URL}/api/agent/logs`,
    log
  );

}

catch (err) {

  console.log(
    'Linux agent send failed:',
    err.message
  );

}

      }

      lastSize = stats.size;

    });

  }
);
async function registerDevice() {

  try {

    await axios.post(

      `${SERVER_URL}/api/agent/heartbeat`,

      {

        deviceId: DEVICE_ID,

        hostname: os.hostname(),

        platform: 'Linux',

        ip: getLocalIP(),

        lastSeen:
          new Date().toISOString()

      }

    );

    console.log(
      'Linux Agent Started'
    );

  }

  catch (err) {

    console.log(
      'Registration failed:',
      err.message
    );

  }

}

registerDevice();
setInterval(

  async () => {

    try {

      await axios.post(

        `${SERVER_URL}/api/agent/heartbeat`,

        {

          deviceId: DEVICE_ID,

          hostname: os.hostname(),

          platform: 'Linux',

          ip: getLocalIP(),

          lastSeen:
            new Date().toISOString()

        }

      );

    }

    catch {}

  },

  60000

);