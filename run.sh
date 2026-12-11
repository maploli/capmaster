#!/bin/bash
# Lance Cap Master React + Node + SQLite sur le réseau local (port 8080)
cd "$(dirname "$0")"
npm run build
HOST_IP=$(hostname -I | awk '{print $1}')
echo "Jeu :   http://${HOST_IP}:8080/"
echo "Stand : http://${HOST_IP}:8080/#stand"
STAND_PIN="${STAND_PIN:-esig2026}" npm start
