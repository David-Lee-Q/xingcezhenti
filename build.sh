#!/bin/sh
# 组装部署产物。assets/data/shots 由平台按 static_routes 直接提供，
# 存在时一并拷贝，便于本地 sh build.sh 后直接跑 dist/。
set -eu
rm -rf dist
mkdir -p dist
cp index.html login.html admin.html papers.html exam.html demo.mp4 dist/
cp server/server.mjs dist/server.mjs
cp static-routes.json run.sh package.json dist/
# 按卷题目包：整卷模考按 key 读取，随题库现场生成（不入库）
# 平台静态路由只认上传时就存在的文件，因此本地构建时必须先生成再打包
if [ ! -d data/papers ] && [ -f data/papers.index.json ]; then
  node scripts/build-papers.mjs
fi
# 图片包：已预打包则复用，本地无包时从 90-图片 现场生成
if [ -f images.pak ] && [ -f images.index.json ]; then
  cp images.pak images.index.json dist/
elif [ -d 90-图片 ]; then
  node scripts/pack-images.mjs 90-图片 dist/images.pak dist/images.index.json
fi
for dir in assets data shots; do
  if [ -d "$dir" ]; then cp -R "$dir" dist/; fi
done
chmod 755 dist/run.sh
