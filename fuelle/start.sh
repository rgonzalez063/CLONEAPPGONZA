#!/usr/bin/env bash
# Starts Fuelle on this computer. Installs and builds the first time, and again whenever VERSION changes.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Node.js is not installed. Get the LTS version from https://nodejs.org and run this again."; exit 1; }
WANT=$(cat VERSION 2>/dev/null || echo unknown); HAVE=$(cat .app-version 2>/dev/null || echo none)
if [ ! -d node_modules ] || [ ! -d .next ] || [ "$WANT" != "$HAVE" ]; then
  echo "Setting up version $WANT, this takes a few minutes the first time..."
  npm install || exit 1
  rm -rf .next
  npm run build || exit 1
  echo "$WANT" > .app-version
fi
echo; echo "Fuelle is starting at http://localhost:3100  (press Ctrl+C to stop)"; echo
( sleep 5; (xdg-open http://localhost:3100 || open http://localhost:3100) >/dev/null 2>&1 ) &
exec npx next start -p 3100
