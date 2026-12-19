<div align="center">
  <img src="https://img.shields.io/badge/PROJECT-%E7%9F%A5%E6%B4%A5%C2%B7%E8%A1%8C%E6%B5%8B%E8%87%AA%E4%B9%A0%E5%AE%A4-356dff?style=for-the-badge" alt="知津·行测自习室">
  <h1>知津 · 行测自习室</h1>
  <p>把 2025–2026 年行测真题变成可刷、可问、可复盘的在线自习室。</p>
  <p>
    <img src="https://img.shields.io/badge/stack-Vanilla%20JS-356dff?style=flat-square" alt="Vanilla JS">
    <img src="https://img.shields.io/badge/data-72%20sets%20%2F%208%2C418%20questions-1f4ef5?style=flat-square" alt="题库">
    <img src="https://img.shields.io/badge/license-Non--Commercial-c2413c?style=flat-square" alt="License">
    <img src="https://img.shields.io/badge/status-online-12805c?style=flat-square" alt="Status">
  </p>
  <p>
    <a href="#特性">特性</a> ·
    <a href="#在线体验">在线体验</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#功能模块">功能模块</a> ·
    <a href="#项目截图">项目截图</a> ·
    <a href="#运营中台">运营中台</a> ·
    <a href="#版权与使用条款">版权</a>
  </p>
</div>

---

## 简介

知津是一个面向公务员考试行测备考的在线自习室。它把仓库里的 **72 套 / 8,418 道** 2025–2026 年国考、省考真题按六大模块拆开，配合每日目标、错题复盘和一个常驻右下角的虚拟老师「小津」，让“翻书刷题”变成“有节奏的练习”。

项目同时包含：

- 刷题主站（章节练习、统计评估、学习计划）
- 登录 / 注册页（磨砂玻璃 + 6 张实景轮播背景）
- 个人中心（学习档案、资料编辑、50 个内置动物头像）
- 6 步首用引导（聚光灯式 spotlight tour）
- 运营中台 `/admin`（题库、用户、答疑、计划、配置、数据导出）

## 特性

- **按章节刷题**：政治理论、常识判断、言语理解、数量关系、判断推理、资料分析六大模块，题目带答案与官方解析。
- **真实账号与云端同步**：注册 / 登录走后端接口，口令服务端哈希存储；登录后学习记录自动备份到云端，多端登录按时间合并恢复。
- **小津虚拟老师**：基于 RIA++ 蒸馏方法的答疑人格，常驻页面右下角，围绕当前章节给方法而不是只给答案。
- **学习数据可复盘**：累计答题、总正确率、连续学习天数、累计用时、模块掌握度一目了然。
- **计划与提醒**：每日目标（20 / 40 / 60 题）、提醒时间、今日任务清单。
- **iOS 液态玻璃质感**：半透明层叠、背景模糊、高光描边，桌面与移动端自适应。
- **首用引导**：首次进入的 6 步聚光灯引导，含“继续上次练习、模块入口、今日安排、小津、数据中心、学习计划”。
- **个人中心与头像**：点顶栏头像进入个人中心，支持三种换头像方式——内置 50 个矢量动物头像（自托管 Twemoji SVG）、昵称首字、自定义上传（自动居中裁切并压缩为 256×256，仅保存在本机）。
- **运营中台**：与前端功能一一对应的内容与用户运营后台，含真实题库统计与导出，支持 Markdown / TXT / JSON / CSV 上传新增试卷。

## 在线体验

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 自习室 | https://37qlyf15q1tgshci5i8.traesite.cn | 刷题、答疑、统计、计划 |
| 登录 / 注册 | https://37qlyf15q1tgshci5i8.traesite.cn/login | 手机号注册，走同源 `/api` 接口 |
| 运营中台 | https://37qlyf15q1tgshci5i8.traesite.cn/admin | 需内部运营账号登录 |

> 登录页与运营中台为站点内的独立入口；账号由 `server.mjs` 接口创建并存储在服务端，浏览器 localStorage 只保留登录态与本地缓存。
>
> 代码仓中的运营端默认使用 **mock 演示账号**：`demo / zhijin-demo`。线上内部账号由部署环境的 `admin/credentials.local.js` 注入，该文件已加入 `.gitignore`，不会提交到代码仓。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 刷题主站 | 原生 JavaScript 构建产物（`assets/index-*.js`，Vite 打包） |
| 组件层 | 原生 HTML / CSS / JavaScript，无框架、无第三方运行时依赖 |
| 图表 | 手写 SVG（折线、面积、迷你趋势、练习量柱状） |
| 登录页 | HTML + CSS（磨砂玻璃、背景轮播、Ken Burns），表单校验与接口调用 |
| 数据持久化 | 浏览器 localStorage（本地缓存）+ 外部 JSON 存储（账号、学习记录、上传试卷，AES-256-GCM 密文） |
| 服务端 | Node 20 原生 HTTP（`server.mjs`），`node:crypto` scrypt 口令哈希与会话令牌 |
| 部署 | function-web：`server.mjs` + `static-routes.json` + 静态资源目录 |
| 头像素材 | Twemoji SVG，自托管 50 个文件（CC-BY 4.0） |

## 快速开始

页面本身是静态资源；账号注册、云端同步与题库上传依赖同源的 `server.mjs` 接口。

### 预览登录页

```bash
python3 -m http.server 8080 -d login
```

打开 `http://localhost:8080`。

### 预览运营中台

运营端页面使用绝对路径 `/assets/admin/`，本地预览时需要映射目录：

```bash
mkdir -p /tmp/zj-admin/assets
cp -R admin /tmp/zj-admin/assets/admin
cp admin/index.html /tmp/zj-admin/admin.html
python3 -m http.server 8080 -d /tmp/zj-admin
```

打开 `http://localhost:8080/admin.html`，使用维护者分配的运营账号登录。

### 部署

部署包需要保持下面的目录与路由结构：

```text
package/
├── build.sh                 # 清空 dist 后打包
├── server.mjs               # 静态服务与路由
├── static-routes.json       # 路由表
├── run.sh                   # 启动脚本
├── html/
│   ├── index.html           # 自习室
│   ├── login.html           # 登录 / 注册
│   └── admin.html           # 运营中台
└── assets/
    ├── index-*.css
    ├── index-*.js           # 主站构建产物
    ├── account.js / account.css
    ├── tour.js / tour.css
    ├── avatars/*.svg        # 50 个动物头像
    ├── login-page/          # 登录页样式、脚本与 6 张背景图
    └── admin/               # 运营中台样式、脚本与题库快照
```

`static-routes.json` 中的三条页面路由：

```json
[
  ["/", { "html": "index.html" }],
  ["/login", { "html": "login.html" }],
  ["/admin", { "html": "admin.html" }]
]
```

`/assets/`、`/data/`、`/shots/` 作为静态目录由网关直接提供服务，因此页面内统一使用绝对路径引用资源。

账号与题库接口的运行参数通过部署环境注入，不写进仓库：

```json
{
  "runtime": {
    "environment": {
      "PORT": "8000",
      "DATA_DIR": "/tmp/zhijin-data",
      "OPS_USER": "<运营账号>",
      "OPS_PASS": "<运营密码>"
    }
  }
}
```

## 功能模块

### 刷题主站

- 六大模块章节入口，展示已练题数与掌握度
- 继续上次练习、今日重点推荐
- 单题作答、正误反馈、官方解析
- 题干为图片的题目从本地图库加载
- 底部四栏导航：学习首页、章节刷题、数据中心、学习计划

### 小津答疑

- 页面右下角常驻虚拟形象，随时唤起
- 基于“先说方法、再给步骤、最后一句提醒”的答疑结构
- 覆盖资料分析、逻辑填空、图形推理、数量关系、常识与备考规划
- 可结合当前章节给出针对性建议

### 学习数据与评估

- 累计答题、总正确率、连续学习天数、累计用时
- 模块掌握度进度条（按各模块作答与正确率计算）
- 学习计划完成度与今日进度环

### 学习计划与提醒

- 每日目标 20 / 40 / 60 题三档
- 提醒时间与浏览器提醒
- 今日任务清单（晨读时政、模块专项、错题复盘）
- 计划数据写入 `zhijin-study-v1`，刷新不丢失

### 账号与个人中心

- 手机号注册 / 登录，走后端接口，口令由服务端 scrypt 加盐哈希存储
- 登录后学习记录自动备份：`GET/PUT /api/state`，多端登录按答题 `updatedAt` 合并、收藏取并集
- 顶栏头像下拉：个人中心、学习计划、数据中心、退出登录
- 个人中心支持修改密码：校验当前密码，更新后其他设备登录自动失效
- 个人中心内可编辑昵称与单位、查看学习档案
- 点头像展开「内置头像 / 昵称首字 / 上传图片」三种方式，选择即生效并持久化
- 上传图片支持 JPG / PNG / WebP，居中裁切压缩为 256×256，不经过服务器

### 首用引导

- 6 步聚光灯引导，按“练习按钮 → 模块入口 → 今日安排 → 小津 → 数据中心 → 学习计划”顺序高亮
- 完成标记写入 `zhijin-tour-home`，仅首次出现
- 目标不可见时自动跳过该步，滚动与窗口变化实时跟随

### 云端同步

- 登录令牌保存在 `zhijin.auth.token`，`sync.js` 在页面加载、切回前台、网络恢复时拉取云端记录
- 合并规则：答题记录按 `updatedAt` 取新，收藏取并集，任务与目标优先本地非空值
- 本地写入后 800ms 防抖上传，15 秒兜底检查一次；离线时静默失败，恢复网络后自动补传

### 登录 / 注册页

- 磨砂玻璃卡片 + 6 张行业实景背景轮播（8 秒切换，Ken Burns 缓慢缩放）
- 登录 / 注册切换、字段校验、错误提示、加载态
- 已登录状态卡片，直接进入自习室
- `login/api.js` 内置接口契约：`POST /api/auth/login`、`POST /api/auth/register`、`POST /api/auth/logout`、`GET /api/auth/me`、`POST /api/auth/forgot-password`；`apiBase` 默认 `/api`，指向同源服务端

## 运营中台

运营中台与前端功能一一对应，入口 `/admin`，使用内部账号登录（7 天会话）。

| 模块 | 能力 |
| --- | --- |
| 数据概览 | 题库总量、今日答题、今日活跃、平均正确率；7 / 14 / 30 天答题趋势；模块正确率；热门试卷；实时动态 |
| 题库管理 | 437 份分模块试卷；按模块、地区、年份、类型筛选与搜索；分页；行内上下架；试卷抽屉展示知识点分布与近 7 天练习量；新增上传支持 Markdown / TXT / JSON / CSV（文件或粘贴），导入前可预览 |
| 用户管理 | 用户列表与身份筛选；累计答题、正确率、连续天数；学习档案抽屉（模块掌握、每日目标、收藏数） |
| 学习计划 | 每日目标三档、提醒时间、任务模板开关，保存后写入本地配置 |
| 小津答疑 | 会话列表与对话详情；运营回复、标记精选、加入知识库 |
| 运营配置 | 首页公告开关与文案预览、首用引导开关、动物头像库开关、首页副标题 |
| 系统设置 | 数据来源统计、题库 JSON / 试卷 CSV / 用户 CSV 导出、版本信息 |

运营端题库数据来自 `admin/data.json`，按 `01-政治理论` 至 `06-资料分析` 目录中 Markdown 的 frontmatter（类型、试卷、地区、年份、模块、题数）离线汇总生成；用户行为、答疑会话为结构化演示数据。

## 项目截图

| 自习室首页 | 登录页 |
| --- | --- |
| ![自习室首页](docs/screenshots/home.jpg) | ![登录页](docs/screenshots/login.jpg) |

| 个人中心与动物头像 | 小津答疑 |
| --- | --- |
| ![个人中心头像](docs/screenshots/avatar-picker.jpg) | ![小津答疑](docs/screenshots/ops-tutor.jpg) |

| 运营中台 · 数据概览 | 运营中台 · 题库管理 |
| --- | --- |
| ![运营概览](docs/screenshots/ops-overview.jpg) | ![题库管理](docs/screenshots/ops-bank.jpg) |

## 项目结构

```text
.
├── 01-政治理论/ … 06-资料分析/   # 六大模块真题（含官方解析）
├── 90-图片/                     # 题目图与公式图（本地化，断网可看）
├── login/                       # 登录 / 注册页源码
├── account/                     # 顶栏头像、个人中心、50 个动物头像
├── tour/                        # 6 步首用引导
├── sync/                        # 学习记录云端同步脚本
├── server/server.mjs            # 账号、同步、题库上传接口（Node 原生 HTTP）
├── admin/                       # 运营中台（页面、样式、脚本、题库快照）
├── docs/screenshots/            # 运行截图
├── scripts/build-full-data.mjs  # 题库数据构建脚本
├── 蒸馏方法参考.md              # 虚拟老师人格蒸馏方法
├── LICENSE                      # 题库使用条款（禁止商业使用）
└── README.md
```

> 刷题主站的构建产物（`html/`、`assets/index-*.js`、`assets/index-*.css`）位于部署包中，未随题库仓库提交；仓库内保留可直接部署的登录页、个人中心、首用引导与运营中台源码。

## 配置说明

前端与运营端的配置均保存在浏览器本地：

| Key | 用途 |
| --- | --- |
| `zhijin-study-v1` | 答题记录、收藏、学习计划、每日目标、提醒（同时同步云端） |
| `zhijin.auth.user` / `zhijin.auth.token` | 当前登录用户与服务端会话令牌 |
| `zhijin.sync.at` | 最近一次云端同步时间戳 |
| `zhijin.avatar` | 当前头像类型（动物 ID / `custom`） |
| `zhijin.avatar.custom` | 自定义上传头像的压缩图片（DataURL） |
| `zhijin-tour-home` | 首用引导完成标记 |
| `zhijin.ops.session` | 运营中台登录会话（7 天） |
| `zhijin.ops.papers` | 运营端试卷上下架状态 |
| `zhijin.ops.uploads` | 无接口环境下的上传试卷本地兜底 |
| `zhijin.ops.plan` / `zhijin.ops.config` | 运营端计划模板与运营配置 |

表单与接口配置见 `login/api.js` 的 `CONFIG`：

```js
var CONFIG = {
  apiBase: '/api',   // 同源接口；留空则退回本地模拟
  timeout: 15000,
  keys: { /* localStorage 键名 */ }
};
```

服务端环境变量：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `8000` | 监听端口 |
| `DATA_DIR` | 系统临时目录下 `zhijin-data` | 未配置外部存储时的本地回退目录，需可写 |
| `STORE_URL` | 空 | 外部 JSON 存储地址（如 MantleDB 的 `/v2/<namespace>/store`） |
| `STORE_SECRET` | 空 | 外部存储的加密密钥，用于 AES-256-GCM 加解密整份数据 |
| `OPS_USER` / `OPS_PASS` | `demo` / `zhijin-demo` | 题库上传接口的运营校验账号，线上通过部署配置注入 |

接口一览：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 手机号注册，返回令牌与用户 |
| POST | `/api/auth/login` | 手机号 / 邮箱登录 |
| POST | `/api/auth/logout` | 注销当前令牌 |
| POST | `/api/auth/password` | 修改密码（校验旧密码，注销其他设备会话） |
| GET | `/api/auth/me` | 读取当前用户 |
| GET / PUT | `/api/state` | 拉取 / 覆盖云端学习记录 |
| GET | `/api/users` | 运营端读取真实注册用户与学习统计（需 `x-ops-user` / `x-ops-pass`） |
| GET | `/api/papers` | 读取运营端上传的试卷 |
| POST | `/api/papers` | 上传试卷（需 `x-ops-user` / `x-ops-pass`） |

## 安全说明

- 登录口令使用 `node:crypto` 的 scrypt 加盐哈希后存储，登录颁发 24 字节随机令牌，有效期 30 天，服务端按用户隔离数据。
- 运营中台登录门在前端完成，仅作演示环境访问控制；题库上传接口在服务端校验 `x-ops-user` / `x-ops-pass`，账号通过部署环境变量注入，不进入仓库。
- 仓库不包含真实账号密码、数据库凭据或密钥文件；线上运营账号保存在未入库的 `admin/credentials.local.js`，代码仓仅保留 mock 演示账号（`demo / zhijin-demo`）。
- 持久化：账号、学习记录与上传试卷合并为一份文档，写入外部匿名 JSON 存储（MantleDB），整份数据用 `STORE_SECRET` 做 AES-256-GCM 加解密，存储端只能看到密文；未配置 `STORE_URL` 时回退到实例内 `DATA_DIR`，仅用于本地开发。
- 外部存储的已知边界：免费匿名存储无 SLA，多实例并发写入为“最后写入胜出”，不适合高并发；正式环境应替换为带事务与备份的数据库。

## 数据来源

题库整理自 2025–2026 年国家公务员考试与各省公务员考试行测真题（网友回忆版），覆盖 72 套试卷、8,418 道题、4,595 张图片，按六大模块归档：

| 模块 | 卷数 | 题数 |
| --- | --- | --- |
| 政治理论 | 72 | 1,011 |
| 常识判断 | 72 | 882 |
| 言语理解与表达 | 72 | 2,032 |
| 数量关系 | 72 | 951 |
| 判断推理 | 72 | 2,311 |
| 资料分析 | 71 | 1,231 |
| **合计** | **72** | **8,418** |

每个模块目录内都有独立 README，说明该模块的卷目与使用方式；图片统一本地化在 `90-图片/`，断网也能查看。

## 版权与使用条款

### 数据来源与题库版权

- 题库的题干、选项、答案与官方解析，版权归原出版方及相关来源方所有；本仓库仅做**整理、编排与配图本地化**。
- 整理、编排与配图本地化部分：**Copyright © 2026 ERRRC**。
- 题库使用条款见 [LICENSE](LICENSE)：**仅限非商业使用**，禁止商业转载、售卖或用于付费产品。

### 本应用版权声明

- **知津 · 行测自习室**（含刷题前端、登录 / 注册页、个人中心与头像系统、首用引导、运营中台）**Copyright © 2026 Go full，保留所有权利**。
- 界面内动物头像素材来自 **Twemoji**（© Twitter, Inc. and other contributors，CC-BY 4.0），已本地化托管并在界面标注来源。
- 未经书面许可，不得将本应用整体或核心部分用于商业用途；引用、二次开发或分发时请保留本段版权与来源声明。

<div align="center">
  <sub>知津 · 行测自习室 · 用真题把备考变成每天可完成的一小步</sub>
</div>
