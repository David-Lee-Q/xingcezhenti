#!/bin/sh
# 组装部署产物：dist/ 下放服务端 + 三个页面 + 静态资源 + 题库数据 + 图片
set -eu
rm -rf dist
mkdir -p dist
cp index.html login.html admin.html demo.mp4 dist/
cp -R assets data shots dist/
cp -R 90-图片 dist/
cp server/server.mjs dist/server.mjs
cp static-routes.json run.sh package.json dist/
chmod 755 dist/run.sh
