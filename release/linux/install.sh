#!/bin/bash

mkdir -p /opt/siem-agent

cp linux-agent.js /opt/siem-agent/
cp config.json /opt/siem-agent/
cp package.json /opt/siem-agent/

cd /opt/siem-agent

npm install

echo "Linux Agent Installed"