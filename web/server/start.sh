#!/bin/bash
cd /home/user/ResearchKit/web/server
rm -f data/platform.db
exec node -e "require('ts-node').register({transpileOnly:true}); require('./src/index.ts');"
