<div align="center">
  <img src="https://img.shields.io/badge/PROJECT-行测备考系统-004BAA?style=for-the-badge" alt="PROJECT">
  <h1>知津 · 行测自习室</h1>
  <p>按章节刷题、做完即看解析、看得见自己弱在哪的行测备考 Web App</p>
  <p>
    <img src="https://img.shields.io/badge/Web%20App-原生%20JS-1f6feb" alt="Web App">
    <img src="https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=node.js" alt="Node.js">
    <img src="https://img.shields.io/badge/题库-8%2C410%20题-004BAA" alt="题库">
    <img src="https://img.shields.io/badge/License-非商业使用-c0392b" alt="License">
  </p>
  <p>
    <a href="#特性">特性</a> ·
    <a href="#在线体验">在线体验</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#接口">接口</a> ·
    <a href="#项目截图">项目截图</a> ·
    <a href="#项目结构">项目结构</a>
  </p>
</div>

## 特性

- **按模块刷题**：政治理论、常识判断、言语理解与表达、数量关系、判断推理、资料分析六大模块，去重后共 17,972 题
- **套卷模考**：试卷库收 2019–2026 共 354 套真题，整套按真实题序与题量作答，交卷后统一出分与解析
- **做题即反馈**：选中选项立刻判对错，错误项标红、正确答案标绿，同步展示官方解析与试卷、题号、qid 溯源
- **小津虚拟老师**：按 RIA++ 蒸馏法输出「考点定位 → 推理链 → 考场最快解法 → 适用边界」，讲方法而不只给结论
- **真实数据评估**：正确率、练习量、连续学习天数、近 7 天趋势、模块掌握度全部由作答记录计算，不注入虚构成绩
- **任务与提醒**：每日题量目标、任务增删勾选、按薄弱模块给建议、页面内提醒与浏览器通知
- **账号与多端同步**：手机号注册登录走服务端接口，口令 scrypt 加盐哈希，学习记录按答题时间合并恢复
- **三种头像**：内置 50 个 Twemoji 动物头像、昵称首字、本地裁切上传（压缩为 256×256，不上传原图）
- **断网可用**：27,602 张题干图与公式图已本地化到 `90-图片/`，题库数据按模块与按卷懒加载

## 在线体验

| 项目 | 地址 |
|---|---|
| 主站 | https://37qlyf15q1tgshci5i8.traesite.cn/ |
| 登录 / 注册 | https://37qlyf15q1tgshci5i8.traesite.cn/login |
| 演示视频 | https://37qlyf15q1tgshci5i8.traesite.cn/demo.mp4 （79 秒，桌面端 1440×900 一镜到底） |

演示账号：仓库不保存任何线上账号，注册时用任意 11 位手机号加 6 位以上密码即可，数据只属于该账号。

## 技术栈

| 层次 | 选型 |
|---|---|
| 页面 | HTML + 原生 JavaScript（无框架），单页状态驱动首页、刷题、数据、计划四个视图 |
| 视觉 | 手写 CSS，iOS 液态玻璃质感：多层半透明、极光渐层、内高光与柔和阴影，桌面侧边工作台 + 窄屏底部导航 |
| 服务端 | Node.js ≥ 20，`node:http` 单文件服务，`node:crypto` 提供 scrypt 与 AES-256-GCM |
| 数据 | 题库 JSON 按模块拆分放 `data/`，图片按目录静态提供 |
| 存储 | 默认本地 JSON（`DATA_DIR`）；配置 `STORE_URL` 时整份加密后写入远端 JSON 存储 |
| 部署 | 静态构建产物 + 同源 Node 进程，`build.sh` 组装 `dist/` |

## 快速开始

```bash
# 1. 复制配置模板并填写运营端与存储参数（不填也能本地跑）
cp execution-config.example.json execution-config.json

# 2. 启动（Node.js 20 及以上）
npm start

# 3. 访问
# http://127.0.0.1:8000          学习首页
# http://127.0.0.1:8000/login    登录 / 注册
```

- 端口默认 `8000`，可用环境变量 `PORT` 覆盖
- 不配置 `STORE_URL` 时数据落在 `DATA_DIR`（默认 `/tmp/zhijin-data`）下的 `store.json`，重启不丢，重新部署会丢
- 首次启动无需迁移，注册即可用；新用户学习记录为空，作答后自动产生真实数据
- 开发模式与生产模式为同一进程，改前端文件刷新页面即生效，改 `server/server.mjs` 需重启

## 功能模块

| 模块 | 可验证功能 |
|---|---|
| 章节刷题 | 六大模块入口；考点筛选（如「片段阅读 955」「逻辑填空 815」）；题干与 qid 搜索；答题卡跳转；收藏与错题筛选 |
| 全题型作答 | 单选即点即判；多选统一提交；判断题按「正确 / 错误」作答；资料分析共享材料与图片题；作答后展示用时 |
| 小津虚拟老师 | 右下角常驻入口；「问小津」针对当前题生成 RIA++ 讲解；「获取 RIA++ 蒸馏讲解」重新生成；面板内展示考点定位、推理链、考场最快解法、适用边界与 qid 溯源 |
| 数据评估 | 完成题目、综合正确率、专注时长、连续学习；近 7 天练习量趋势与目标对比；模块掌握度；阶段能力评估；最近错题 |
| 任务计划 | 新建任务（任务名称、练习模块、计划题量、完成日期、提醒时间）；勾选完成；删除任务；每日题量目标调节；每日学习提醒 |
| 账号与同步 | 注册、登录、退出；个人中心改密（其他设备令牌失效）；登录后学习记录云端备份；换设备按答题时间合并 |
| 个人中心 | 学习档案与模块掌握；昵称与单位编辑；三种头像（内置动物 / 昵称首字 / 自定义上传裁切） |
| 首用引导 | 首次进入 6 步聚光灯引导，依次高亮继续练习、模块入口、今日安排、小津老师、数据中心、学习计划 |
| 运营端 | `/admin` 查看注册用户与学习概况（接口需运营账号鉴权，凭据不入库） |

## 接口

服务端为同源 Node 进程，所有接口返回 JSON，错误体统一为 `{"error":"可读文案"}`。

| 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|
| POST | `/api/auth/register` | 注册，入参 `{name, phone, password, organization}`，返回 `{token, user}` | 无 |
| POST | `/api/auth/login` | 登录，入参 `{identifier, password}`，返回 `{token, user}` | 无 |
| POST | `/api/auth/logout` | 退出登录，返回 `{ok:true}` | Bearer |
| GET | `/api/auth/me` | 当前用户，返回 `{user}` | Bearer |
| POST | `/api/auth/password` | 改密，入参 `{oldPassword, newPassword}`，改后其他设备令牌失效 | Bearer |
| GET | `/api/state` | 拉取云端学习记录，返回 `{state}` | Bearer |
| PUT | `/api/state` | 覆盖云端学习记录，入参 `{state}` | Bearer |
| GET | `/api/users` | 用户列表与学习概况 | `x-ops-user` / `x-ops-pass` |
| GET | `/api/papers` | 试卷列表（当前返回空数组，预留） | 无 |

状态码约定：`200` 成功，`400` 校验失败，`401` 未登录或密码错误，`409` 手机号已注册。

## 项目截图

| 学习首页 | 章节刷题与即时解析 |
|---|---|
| ![学习首页](docs/screenshots/zhijin-01-home.jpg) | ![章节刷题](docs/screenshots/zhijin-02-practice.jpg) |

| 小津 RIA++ 讲解 | 数据中心与学习计划 |
|---|---|
| ![小津老师](docs/screenshots/zhijin-03-tutor.jpg) | ![数据中心与学习计划](docs/screenshots/zhijin-04-stats-plan.jpg) |

| 个人中心与头像 | 登录 / 注册 |
|---|---|
| ![个人中心](docs/screenshots/zhijin-05-avatar.jpg) | ![登录](docs/screenshots/zhijin-07-login.jpg) |

更多截图见 [`docs/screenshots/`](docs/screenshots)。

## 数据与持久化

- 题库：`data/catalog.json` 记录模块清单与题量，`data/questions-<module>.json` 按模块懒加载，去重后合计 17,972 题（覆盖 354 套试卷）
- 试卷：`data/papers.index.json` 记录每套卷的年份、地区、题量与题目包 key，模考页只按 key 拉当卷题目包
- 图片：题目图在 `90-图片/题目图`，解析公式图在 `90-图片/公式图`，共 27,602 张，页面按 `/images/...` 直接访问
- 用户数据：`store.json` 内保存 `users`、`tokens`、`states` 三部分，学习记录结构为 `answers` / `favorites` / `sessions` / `tasks` / `goal`
- 远端存储：配置 `STORE_URL` 后整份 JSON 用 `STORE_SECRET` 派生的 AES-256-GCM 密钥加密再写入，远端不落明文
- 备份：远端存储自身即备份；本地模式直接备份 `DATA_DIR/store.json`
- 不提交任何凭据文件，见 [.gitignore](.gitignore)

## 配置说明

`execution-config.json`（本机使用，已被忽略，模板见 [`execution-config.example.json`](execution-config.example.json)）：

| 变量 | 必填 | 说明 |
|---|---|---|
| `PORT` | 否 | 服务端口，默认 `8000` |
| `DATA_DIR` | 否 | 本地存储目录，默认 `/tmp/zhijin-data` |
| `STORE_URL` | 否 | 远端 JSON 存储地址，配置后启用云端持久化 |
| `STORE_SECRET` | 否 | 整份加密密钥字符串，配置 `STORE_URL` 时必填 |
| `OPS_USER` | 否 | 运营端账号，未配置时 `/api/users` 一律拒绝 |
| `OPS_PASS` | 否 | 运营端密码 |

运营端前端凭据放在 `assets/admin/credentials.local.js`（由 [`credentials.example.js`](assets/admin/credentials.example.js) 复制而来），同样不进仓库。

## 项目结构

```text
.
├── index.html                 主应用外壳：/ 首页、/practice 章节刷题、/papers 套卷刷题、/stats 数据中心、/plan 学习计划
├── exam.html                  整卷模考页（/exam，独立全屏考场）
├── login.html                 登录 / 注册页
├── admin.html                 运营端页面
├── assets/
│   ├── index-h4ZmYz0J.js      主应用脚本（构建产物，含前端路由）
│   ├── index-_0CemU4h.css     主应用样式（构建产物）
│   ├── papers.js / papers.css 套卷刷题视图（挂载到主应用外壳的书架）
│   ├── exam.js / exam.css     整卷模考：整卷作答、答题卡、交卷出分、解析回看
│   ├── account.js / account.css   个人中心、头像与改密
│   ├── sync.js                云端记录同步（加载、切前台、网络恢复时拉取）
│   ├── tour.js / tour.css     首用聚光灯引导（仅学习首页触发）
│   ├── shot.js                截图辅助（带 ?shot= 参数时自动跳视图）
│   ├── brand.css              品牌色与 Logo 尺寸适配
│   ├── admin/                 运营端脚本、样式与凭据示例
│   └── login-page/            登录页脚本、样式与背景图
├── server/server.mjs          同源 Node 服务端：鉴权、同步、运营端、静态资源
├── data/                      题库 JSON（catalog + 六模块题目 + 试卷索引 + papers/ 按卷题目包）
├── 90-图片/                   题目图与公式图，按 /images/ 提供
├── 01-政治理论 … 06-资料分析   原始真题 Markdown（72 套卷，见下方题库索引）
├── scripts/
│   ├── import-naoku.mjs       考公脑库 → 本项目 schema：转换、图片本地化、跨库去重
│   ├── dedupe-questions.mjs   题库去重与目录 / 试卷索引重算
│   ├── build-papers.mjs       按卷生成整卷题目包（产物提交在 data/papers/）
│   └── pack-images.mjs        图片打包为单文件 images.pak
├── docs/
│   ├── contest-post.md        作品说明帖正文
│   └── screenshots/           桌面端与运营端截图
├── shots/                     参赛帖配图与在线文本页
├── demo.mp4                   演示视频（79 秒）
├── build.sh / run.sh          部署构建与启动脚本
├── static-routes.json         页面路由与视频映射
└── execution-config.example.json  运行时配置模板
```

## 部署

```bash
# 1. 组装产物：dist/ 内含服务端、三个页面、assets、data、图片、视频
sh build.sh

# 页面路由：/ /home、/practice、/papers、/stats、/plan 共用主应用外壳，/exam 为独立考场，/login /admin 为独立页面
# 2. 以 function-web 形态发布 dist/，启动脚本 run.sh，端口 8000
#    静态目录 /assets/ /data/ /shots/ /images/ 由服务端与静态路由共同提供
```

- 运行环境需 Node.js 20 及以上，`run.sh` 只做一件事：`node server.mjs`
- 服务端会自动识别静态根目录：与 `server.mjs` 同级的 `index.html`、`./html/`、或上级目录，三种形态都能直接跑
- 更换部署环境时，把 `STORE_URL` 与 `STORE_SECRET` 一起带过去，学习记录即可延续；只带 `STORE_URL` 无法解密历史数据

## 题库索引

仓库同时保存原始真题，供离线查阅，按模块分目录，每套卷每模块一篇笔记。目录内笔记覆盖 2025–2026 年 72 套卷：

| 模块 | 卷数 | 题数 |
|---|---|---|
| [01-政治理论](01-政治理论) | 72 | 1,011 |
| [02-常识判断](02-常识判断) | 72 | 882 |
| [03-言语理解与表达](03-言语理解与表达) | 72 | 2,032 |
| [04-数量关系](04-数量关系) | 72 | 951 |
| [05-判断推理](05-判断推理) | 72 | 2,311 |
| [06-资料分析](06-资料分析) | 71 | 1,231 |
| **合计** | **72** | **8,418** |

- 用 Obsidian 打开目录可直接点开链接与图片；VS Code / Typora 用预览模式查看
- 每题标注 `qid`，可回溯原始题库；多选题与判断题的答案以文字形式给出
- 蒸馏方法论见 [`蒸馏方法参考.md`](蒸馏方法参考.md)，只想刷题看解析时无需蒸馏

应用内题库（`data/`）为 2019–2026 年真题去重后的 **17,972 道 / 354 套卷**：

| 年份 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|
| 套数 | 63 | 51 | 46 | 39 | 42 | 41 | 41 | 31 |

- 同一道题常被多套试卷重复收录（qid 相同），已按 qid 合并，并保留 `sources` 记录它出现在哪些试卷，因此「17,972 道」与「卷内题次 3.5 万+」统计口径不同
- 2019–2024 年数据来自考公脑库，2025–2026 年数据来自 ERRRC/xingcezhenti，两库交叉去重：同题干、同选项、同答案的题目只保留一条
- 整卷模考的题目包按卷生成（`data/papers/<key>.json`，由 [`scripts/build-papers.mjs`](scripts/build-papers.mjs) 产出并随仓库提交），避免为一道题拉下整个模块题库

## 数据来源

| 来源 | 覆盖 | 说明 |
|---|---|---|
| [考公脑库](https://gitee.com/jangviktor/GongkaoNaoku) | 2019–2024 国考 / 省考 / 联考，282 套卷 | 提供结构化题库（SQLite）与配图；本题库用 [`scripts/import-naoku.mjs`](scripts/import-naoku.mjs) 转换、图片本地化并跨库去重 |
| [ERRRC/xingcezhenti](https://github.com/ERRRC/xingcezhenti) | 2025–2026 国考 / 省考 / 联考，72 套卷 | 提供 Markdown 真题与蒸馏方法 |

> **仅供学习**：本项目所有真题、解析与配图仅用于个人备考学习与技术研究，不含任何商业用途。题目、答案与解析的著作权归原命题机构与出版方所有；如来源方或权利人认为使用不当，请联系删除，我们会立即处理。

## 交付文档

| 文档 | 说明 |
|---|---|
| [`docs/contest-post.md`](docs/contest-post.md) | 作品说明：个人介绍、产品简介、体验地址、演示视频、TRAE 实践过程、Session ID、原创与合规说明 |
| [`docs/screenshots/`](docs/screenshots) | 桌面端、登录页、运营端截图 |
| [`demo.mp4`](demo.mp4) | 演示视频：首页 → 刷题 → 解析 → 小津讲解 → 数据中心 → 学习计划 → 手机端 |
| [`LICENSE`](LICENSE) | 题库使用条款 |
| [`蒸馏方法参考.md`](蒸馏方法参考.md) | RIA-TV++ 拆书方法论与踩坑记录 |

## 安全说明

- 口令用 `node:crypto` 的 scrypt 加盐哈希存储，服务端不保存明文
- 登录令牌为随机会话串，有效期 30 天；改密后同账号其他设备的令牌立即失效，当前设备保持登录
- 学习记录整份加密后写入远端存储，密钥只存在于运行时环境变量
- `execution-config.json` 与 `assets/admin/credentials.local.js` 已加入 `.gitignore`，仓库只保留占位模板
- 运营端接口校验 `x-ops-user` / `x-ops-pass`，未配置运营账号时一律返回 401

## 仓库地址

https://github.com/David-Lee-Q/xingcezhenti

## 版权

- 题库内容（题干、选项、答案、官方解析）版权归原出版方与来源方所有；2019–2024 年数据来自 [考公脑库](https://gitee.com/jangviktor/GongkaoNaoku)，2025–2026 年数据来自 [ERRRC/xingcezhenti](https://github.com/ERRRC/xingcezhenti)，本题库只做格式转换、图片本地化与跨库去重。
- 仅授权个人学习备考使用，**仅供学习**，禁止商业使用与二次分发，完整条款见 [`LICENSE`](LICENSE)。
- 应用「知津 · 行测自习室」（含前端、服务端、视觉设计与交互逻辑）**Copyright © 2026 Go full，保留所有权利**。
- 界面内动物头像素材来自 Twemoji（CC-BY 4.0），已本地化托管并在弹窗标注来源。

<div align="center">
  <sub>把每一道题，变成上岸的底气。</sub>
</div>
