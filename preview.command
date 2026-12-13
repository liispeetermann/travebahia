#!/bin/bash
# Double-click to preview travelbahia.com on this Mac.
# Rebuilds the site, starts a local server and opens it in your browser.
# Keep this window open while you browse; close it (or press Ctrl+C) to stop.
cd "$(dirname "$0")"
PORT=8081
echo "Building the site…"
./build.sh || { echo "Build failed — see the message above."; read -r -p "Press Return to close." _; exit 1; }
# stop an earlier preview still using the port
OLD=$(lsof -ti tcp:$PORT 2>/dev/null); [ -n "$OLD" ] && kill $OLD 2>/dev/null && sleep 0.5
( sleep 1; open "http://localhost:$PORT/" ) &
echo ""
echo "Preview running at http://localhost:$PORT/  —  close this window to stop it."
exec perl tools/serve.pl $PORT .
