# SIEM Security Console

A full-stack Security Information and Event Management (SIEM) platform built using React, Node.js, Express, MongoDB, Socket.IO, and JWT Authentication.

The platform provides real-time security monitoring, threat detection, log analysis, and security visualization across both Windows and Linux environments. Security events are collected, classified, stored in MongoDB, and displayed through an interactive dashboard with live updates.

---

## Features

### Authentication & Access Control

* User Registration
* Secure Login
* JWT Authentication
* Protected API Routes
* Session Management
* Logout Functionality

---

## Real-Time Security Monitoring

* Live Security Event Streaming using Socket.IO
* Real-Time Dashboard Updates
* Severity-Based Event Classification
* Device-Specific Log Isolation
* Event Persistence using MongoDB

---

## Windows Security Monitoring

Monitors Windows Security Event Logs and detects:

* Failed Login Attempts (Event ID 4625)
* Successful Logins (Event ID 4624)
* User Logoff Events (Event ID 4634)
* Privilege Escalation Events (Event ID 4672)
* Account Enumeration Events (Event ID 4798)
* Security Group Enumeration Events (Event ID 4799)
* Credential Access Events (Event ID 5379)
* Cryptographic Operations Events (Event ID 5061)

---

## Linux Security Monitoring

Monitors Linux Authentication Logs and detects:

* Authentication Failures
* Brute Force Attempts
* Sudo Authentication Failures
* Failed Login Attempts
* General System Activity

---

## Security Dashboard

* Critical Alert Tracking
* Total Security Events
* Failed Login Monitoring
* Suspicious IP Detection
* Threat Severity Distribution
* Top Detected Events
* Live Security Logs

---

## Security Analytics

* Threat Severity Analysis
* Event Frequency Distribution
* Attack Trend Visualization
* Top Security Events
* Security Metrics Overview

---

## Threat Intelligence

* Global Attack Surface Visualization
* Suspicious Activity Tracking
* High-Risk Threat Monitoring
* Threat Feed Dashboard
* Attack Origin Mapping

---

## Security Alerts

* Authentication Failure Alerts
* Brute Force Detection Alerts
* High Severity Event Alerts
* Critical Incident Tracking

---

## Reporting

* Export Logs to CSV
* Export Reports to PDF
* Historical Event Review

---

## Technology Stack

### Frontend

* React.js
* Tailwind CSS
* Recharts
* React Simple Maps
* Socket.IO Client
* Lucide React

### Backend

* Node.js
* Express.js
* MongoDB Atlas
* Mongoose
* Socket.IO
* JWT Authentication

### Security Monitoring

#### Windows

* PowerShell
* Windows Event Viewer
* Windows Security Event Logs

#### Linux

* `/var/log/auth.log`
* Authentication Log Monitoring
* Brute Force Detection Engine

---

## Device-Based Log Isolation

Each monitored system is assigned a unique Device ID.

### Windows

Uses the machine UUID:

```bash
wmic csproduct get UUID
```

### Linux

Uses:

```bash
cat /etc/machine-id
```

This ensures logs from different systems remain isolated and prevents events from multiple devices from being mixed together.

---

## Project Architecture

```text
Windows Event Logs / Linux Auth Logs
                    │
                    ▼
         Threat Detection Engine
                    │
                    ▼
              MongoDB Atlas
                    │
                    ▼
         Socket.IO Real-Time Layer
                    │
                    ▼
          Security Dashboard UI
```

---

## Screenshots

### Login Page

![Login Page](screenshots/LoginPage.png)

---

### Windows Dashboard

![Windows Dashboard](screenshots/Windows-Dashboard.png)

---

### Windows Analytics

![Windows Analytics](screenshots/Windows-Analytics.png)

---

### Windows Threat Intelligence

![Windows Threat Intelligence](screenshots/Windows-ThreatIntel.png)

---

### Windows Security Logs

![Windows Logs](screenshots/Windows-Logs.png)

---

### Linux Dashboard

![Linux Dashboard](screenshots/Linux-Dashboard.png)

---

### Linux Analytics

![Linux Analytics](screenshots/Linux-Analytics.png)

---

### Linux Threat Intelligence

![Linux Threat Intelligence](screenshots/Linux-ThreatIntel.png)

---

### Linux Security Logs

![Linux Logs](screenshots/Linux-Logs.png)

---

### Linux Security Alerts

![Linux Alerts](screenshots/Linux-alerts.png)

---

### Brute Force Detection

![Brute Force Detection](screenshots/BruteForce.png)

---

### Global Attack Surface

![Global Attack Surface](screenshots/GlobalAttackSurface.png)

---

## Installation

### Clone Repository

```bash
git clone https://github.com/aryanpatanwal/siem-security-console.git

cd siem-security-console
```

---

### Backend Setup

```bash
cd backend
npm install
```

Create `.env`

```env
PORT=5000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secret_key
```

Start Backend

```bash
npm start
```

---

### Frontend Setup

```bash
cd frontend
npm install
```

Create `.env`

```env
REACT_APP_API_URL=http://localhost:5000
```

Start Frontend

```bash
npm start
```

---

## Demonstrated Security Events

### Windows

* Login Failed
* User Logoff
* Privilege Escalation
* Credential Access
* Cryptographic Operations
* Account Enumeration
* Security Group Enumeration

### Linux

* Authentication Failure
* Brute Force Detection
* Sudo Authentication Failure
* System Activity Monitoring

---

## Future Improvements

* GeoIP Integration
* Email Alerting
* Role-Based Access Control (RBAC)
* Multi-Host Monitoring
* Threat Feed API Integration
* Docker Deployment
* Kubernetes Deployment
* Incident Response Automation

---

## Author

**Aryan Patanwal**

Cybersecurity Project | SIEM Security Console

---

## License

This project is intended for educational, research, and portfolio purposes.
