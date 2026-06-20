
const axios = require('axios');
const os = require('os');
const fs = require('fs');
const processedEvents =
  new Set();
const { execSync } =
  require('child_process');

const getWindowsEvents =
  require('../windowsLogs');
const config =
  JSON.parse(
    fs.readFileSync(
      './config.json',
      'utf8'
    )
  );

const SERVER_URL =
  config.serverUrl;

const isWindows =
  process.platform === 'win32';

const failedAttempts = {};
const compromiseTracker = {};
const sprayTracker = {};
const privilegeTracker = {};
const logFile = '/var/log/auth.log';

let lastSize = 0;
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
const DEVICE_ID =
  getDeviceId();
  console.log(
  'Agent Started:',
  DEVICE_ID
);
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
  console.log(
  'LINUX DEVICE ID:',
  DEVICE_ID
);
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
      const uniqueId =
  `${event.Id}-${event.TimeCreated}`;

if (processedEvents.has(uniqueId))
  continue;

processedEvents.add(uniqueId);
      console.log(
  'EVENT ID:',
  event.Id
);
      const eventKey =
  `${event.Id}-${event.TimeCreated}`;

if (
  processedEvents.has(
    eventKey
  )
) {
  continue;
}

processedEvents.add(
  eventKey
);

      
  let severity = 'LOW';

if (

  event.Id === 4625 ||
  event.Id === 4740 ||
  event.Id === 4719 ||
  event.Id === 7045

) {

  severity = 'HIGH';

}

else if (

  event.Id === 4672 ||
  event.Id === 4688 ||
  event.Id === 4697 ||
  event.Id === 4698 ||
  event.Id === 4728 ||
  event.Id === 4732 ||
  event.Id === 5061 ||
  event.Id === 5379

) {

  severity = 'MEDIUM';

}

  const eventNames = {

  4624: 'Login Success',

  4625: 'Login Failed',

  4634: 'User Logoff',

  4672: 'Privilege Esc',

  4688: 'Process Created',

  4697: 'Service Installed',

  4698: 'Scheduled Task Created',

  4719: 'Audit Policy Changed',

  4720: 'User Account Created',

  4726: 'User Account Deleted',

  4728: 'User Added To Group',

  4732: 'User Added To Local Group',

  4740: 'Account Locked',

  4798: 'Account Enumeration',

  4799: 'Group Enumeration',

  4907: 'Audit Policy Changed',

  5061: 'Cryptographic Operation',

  5156: 'Firewall Allowed Connection',

  5157: 'Firewall Blocked Connection',

  5379: 'Credential Access',

  7045: 'Service Installed'

};
const eventName =
  eventNames[event.Id] ||
  `Windows Event ${event.Id}`;

  console.log(
  'WINDOWS DEVICE ID:',
  DEVICE_ID
);
  const log = {

  id: Date.now(),

  deviceId: DEVICE_ID,

  hostname: os.hostname(),

  platform: 'Windows',

  event: eventName,

  severity,

  ip: getLocalIP(),

  user:
  event.Message
    ?.match(
      /Account Name:\s+([^\r\n]+)/i
    )?.[1]
    ?.trim()
  || 'Unknown',

  timestamp: new Date()

};
const user = log.user;
const now = Date.now();
if (event.Id === 4625) {


  const ip = log.ip;

if (!sprayTracker[ip]) {

  sprayTracker[ip] = {
    users: new Set(),
    timestamps: []
  };

}

sprayTracker[ip].users.add(user);

sprayTracker[ip].timestamps.push(
  Date.now()
);

sprayTracker[ip].timestamps =
  sprayTracker[ip].timestamps.filter(
    time =>
      Date.now() - time < 60000
  );
  if (

  sprayTracker[ip].users.size >= 5 &&

  sprayTracker[ip].timestamps.length >= 5

) {

  const sprayLog = {

    id: Date.now(),

    deviceId: DEVICE_ID,

    hostname: os.hostname(),

    platform: 'Windows',

    event:
      'PASSWORD SPRAYING DETECTED',

    severity: 'HIGH',

    ip,

    user: 'MULTIPLE USERS',

    timestamp: new Date()

  };
  await axios.post(
  `${SERVER_URL}/api/agent/logs`,
  sprayLog
);



  sprayTracker[ip] = {
    users: new Set(),
    timestamps: []
  };

}


  if (!compromiseTracker[user]) {

    compromiseTracker[user] = [];

  }

  compromiseTracker[user].push(now);

  compromiseTracker[user] =
    compromiseTracker[user].filter(
      time => now - time < 300000
    );

}
if (event.Id === 4624) {

  const user = log.user;

  const attempts =
    compromiseTracker[user] || [];

  if (attempts.length >= 5) {

    const compromiseLog = {

      id: Date.now(),

      deviceId: DEVICE_ID,

      hostname: os.hostname(),

      platform: 'Windows',

      event:
        'POSSIBLE ACCOUNT COMPROMISE',

      severity: 'HIGH',

      ip: getLocalIP(),

      user,

      timestamp: new Date()

    };
    await axios.post(
  `${SERVER_URL}/api/agent/logs`,
  compromiseLog
);

  

    compromiseTracker[user] = [];

  }

}
if (event.Id === 4672) {

  privilegeTracker[user] = {

    elevated: true,

    time: now

  };

}
if (

  event.Id === 4728 ||

  event.Id === 4732

) {

  const record =
    privilegeTracker[user];

  if (

    record &&

    record.elevated &&

    now - record.time < 300000

  ) {

    const correlationLog = {

      id: Date.now(),

      deviceId: DEVICE_ID,

      hostname: os.hostname(),

      platform: 'Windows',

      event:
        'PRIVILEGE ESCALATION CHAIN',

      severity: 'HIGH',

      ip: getLocalIP(),

      user,

      timestamp: new Date()

    };
    await axios.post(
  `${SERVER_URL}/api/agent/logs`,
  correlationLog
);

  

    delete privilegeTracker[user];

  }

}
if (event.Id === 4625) {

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

      platform: 'Windows',

      event: 'BRUTE FORCE DETECTED',

      severity: 'HIGH',

      ip: getLocalIP(),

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
  'DEVICE REGISTER:',
  DEVICE_ID,
  'Windows',
  getLocalIP()
);

      console.log(
  'INSERTING WINDOWS LOG:',
  log.event
);
try {
  console.log(
  'SENDING:',
  log.event
);
  await axios.post(
    `${SERVER_URL}/api/agent/logs`,
    log
  );

}
catch (err) {

  console.log(
    'Agent send failed:',
    err.message
  );

}



    }

  }, 15000);

}
setInterval(

  async () => {

    try {

      await axios.post(

        `${SERVER_URL}/api/agent/heartbeat`,

        {

          deviceId: DEVICE_ID,

          hostname: os.hostname(),

          platform: 'Windows',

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