@echo off
cd /d E:\BETIQ
rem Bound the Node heap (3.8 GB machine — default heap sizing causes OOM crashes)
set NODE_OPTIONS=--max-old-space-size=1024
npm run dev > .dev.log 2>&1
