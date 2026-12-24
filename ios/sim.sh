#!/bin/sh
# usage: SIM=<udid> ios/sim.sh <name> [launch args...]
# Builds nothing: installs the last Simulator build, starts it with those arguments (Hooks.swift lists them), and saves
# build/shots/<name>.png. The recordings come from BASE, a server started with ios/serve.mjs (default http://localhost:8123).
cd "$(dirname "$0")"
: "${SIM:?set SIM to a simulator udid}"
N=$1; shift
ID=com.borodutch.yawn
xcrun simctl terminate "$SIM" $ID 2>/dev/null
[ -n "$KEEP" ] || xcrun simctl install "$SIM" "${APP:-build/dd/Build/Products/Debug-iphonesimulator/Yawn.app}"
xcrun simctl launch "$SIM" $ID -base "${BASE:-http://localhost:8123}" -nomail 1 "$@" > /dev/null
sleep "${WAIT:-5}"
mkdir -p build/shots
xcrun simctl io "$SIM" screenshot $DISPLAY_ARGS "build/shots/$N.png" > /dev/null 2>&1
