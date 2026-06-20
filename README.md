# SIEM Security Console

A Security Information and Event Management (SIEM) platform developed using React, Node.js, Express and SQLite.

The platform collects security events from Windows and Linux endpoints using custom agents, performs basic threat detection, stores logs centrally, and provides a real-time monitoring dashboard.

---

# Features

## Endpoint Monitoring

- Windows Agent
- Linux Agent
- Device Registration
- Heartbeat Monitoring
- Online / Offline Agent Tracking

## Security Log Collection

### Windows

- Security Event Logs
- Login Success Events
- Login Failure Events
- Credential Access Events
- Account Enumeration Events
- Privilege Escalation Events

### Linux

- Authentication Failures
- SSH Login Monitoring
- Invalid User Attempts
- Sudo Activity Monitoring
- Session Monitoring

---

## Threat Detection

### Windows

- Failed Login Detection
- Credential Access Detection
- Account Enumeration Detection
- Privilege Escalation Detection

### Linux

- Brute Force Detection
- Password Spraying Detection
- Possible Account Compromise Detection
- Privilege Escalation Chain Detection

---

## Dashboard Capabilities

- Real-Time Log Monitoring
- Agent Inventory
- Severity Distribution
- Top Event Analytics
- Search and Filtering
- CSV Export
- PDF Export

---

# Technology Stack

## Frontend

- React.js
- Tailwind CSS
- Recharts
- Socket.IO Client

## Backend

- Node.js
- Express.js
- SQLite3
- Socket.IO

## Agents

### Windows Agent

- Node.js
- PowerShell
- Windows Security Event Logs

### Linux Agent

- Node.js
- Chokidar
- auth.log Monitoring

---

# System Architecture

```text
+--------------------+
| Windows Endpoint   |
| SIEM Agent         |
+---------+----------+
          |
          |
          v

+--------------------+
|                    |
|  SIEM Backend API  |
|  Node.js/Express   |
|                    |
+---------+----------+
          |
          |
          v

+--------------------+
|    SQLite DB       |
+---------+----------+
          |
          |
          v

+--------------------+
| React Dashboard    |
| Security Console   |
+--------------------+

          ^
          |
          |

+--------------------+
| Linux Endpoint     |
| SIEM Agent         |
+--------------------+
```

---

# Screenshots

## Dashboard

Real-time overview of alerts, event volume, suspicious activity and threat distribution.

![Dashboard](screenshots/Dashboard.png)

---

## Live Security Logs

Centralized log monitoring with severity classification and event details.

![Logs](screenshots/Logs.png)

---

## Agent Management

Monitor connected Windows and Linux endpoints, online status, last seen activity and log volume.

![Agents](screenshots/Agents.png)

---

## Alert Management

View and investigate generated security alerts.

![Alerts](screenshots/Alerts.png)

---

## Security Analytics

Visual analysis of event trends and threat patterns.

![Analytics](screenshots/Analytics.png)

---

## Threat Intelligence

Threat intelligence dashboard showing indicators and threat-related information.

![Threat Intelligence](screenshots/Threat-Intel.png)

---

## Attack Surface Monitoring

Visualization of attack surface exposure and monitored assets.

![Attack Surface](screenshots/Attack-Surface.png)

---

# Project Structure

```text
SIEM-Dashboard
│
├── frontend
│   ├── src
│   ├── public
│   └── package.json
│
├── backend
│   ├── agent
│   ├── middleware
│   ├── server.js
│   ├── db.js
│   ├── initDb.js
│   └── package.json
│
├── release
│   ├── windows
│   └── linux
│
├── screenshots
│
└── README.md
```

---

# Database

SQLite is used as the central log repository.

## Tables

### users

Stores dashboard user accounts.

### devices

Stores monitored endpoint information.

### logs

Stores all collected security events.

---

# Windows Agent Installation

Navigate to:

```bash
release/windows
```

Run:

```bash
install.bat
```

as Administrator.

The installer:

- Creates C:\SIEM-Agent
- Copies required files
- Registers a Windows Scheduled Task
- Starts automatically on system startup

---

# Linux Agent Installation

Navigate to:

```bash
release/linux
```

Run:

```bash
chmod +x install.sh
sudo ./install.sh
```

The installer:

- Installs dependencies
- Deploys the Linux Agent
- Monitors authentication logs
- Sends events to the SIEM server

---

# Threat Detection Rules

## Brute Force Detection

Triggered when multiple authentication failures are detected for the same user within a short time period.

Severity: HIGH

---

## Password Spraying Detection

Triggered when a single source attempts authentication against multiple accounts.

Severity: HIGH

---

## Account Compromise Detection

Triggered when repeated authentication failures are followed by a successful login.

Severity: HIGH

---

## Privilege Escalation Chain

Triggered when a successful login is followed by privileged command execution.

Severity: HIGH

---

# Reporting

The dashboard supports:

- CSV Export
- PDF Export

for security reporting and log analysis.

---

# Future Scope

- Email Alerting
- Threat Intelligence Feed Integration
- Elasticsearch Support
- Sysmon Integration
- Advanced Correlation Rules
- Multi-Tenant Support
- Role-Based Access Control (RBAC)

---

# Author

Aryan Patanwal

Cyber Security Internship Project
