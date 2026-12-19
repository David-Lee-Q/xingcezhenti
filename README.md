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
- **小津虚拟老师**：基于 RIA++ 蒸馏方法的答疑人格，常驻页面右下角，围绕当前章节给方法而不是只给答案。
- **学习数据可复盘**：累计答题、总正确率、连续学习天数、累计用时、模块掌握度一目了然。
- **计划与提醒**：每日目标（20 / 40 / 60 题）、提醒时间、今日任务清单。
- **iOS 液态玻璃质感**：半透明层叠、背景模糊、高光描边，桌面与移动端自适应。
- **首用引导**：首次进入的 6 步聚光灯引导，含“继续上次练习、模块入口、今日安排、小津、数据中心、学习计划”。
- **个人中心与头像**：点顶栏头像进入个人中心，支持三种换头像方式——内置 50 个矢量动物头像（自托管 Twemoji SVG）、昵称首字、自定义上传（自动居中裁切并压缩为 256×256，仅保存在本机）。
- **运营中台**：与前端功能一一对应的内容与用户运营后台，含真实题库统计与导出。

## 在线体验

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 自习室 | https://37qlyf15q1tgshci5i8.traesite.cn | 刷题、答疑、统计、计划 |
| 登录 / 注册 | https://37qlyf15q1tgshci5i8.traesite.cn/login | 手机号注册，本地模拟接口 |
| 运营中台 | https://37qlyf15q1tgshci5i8.traesite.cn/admin | 需内部运营账号登录 |

> 登录页与运营中台为静态站点内的独立入口；账号数据保存在浏览器 localStorage，不涉及服务端数据库。
>
> 代码仓中的运营端默认使用 **mock 演示账号**：`demo / zhijin-demo`。线上内部账号由部署环境的 `admin/credentials.local.js` 注入，该文件已加入 `.gitignore`，不会提交到代码仓。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 刷题主站 | 原生 JavaScript 构建产物（`assets/index-*.js`，Vite 打包） |
| 组件层 | 原生 HTML / CSS / JavaScript，无框架、无第三方运行时依赖 |
| 图表 | 手写 SVG（折线、面积、迷你趋势、练习量柱状） |
| 登录页 | HTML + CSS（磨砂玻璃、背景轮播、Ken Burns）+ Web Crypto 口令哈希 |
| 数据持久化 | localStorage |
| 部署 | 静态 function-web：Node 20 + `server.mjs` + `static-routes.json` |
| 头像素材 | Twemoji SVG，自托管 50 个文件（CC-BY 4.0） |

## 快速开始

项目是纯静态站点，不需要安装依赖即可预览页面。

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

- 手机号注册 / 登录，口令本地哈希存储
- 顶栏头像下拉：个人中心、学习计划、数据中心、退出登录
- 个人中心内可编辑昵称与单位、查看学习档案
- 点头像展开「内置头像 / 昵称首字 / 上传图片」三种方式，选择即生效并持久化
- 上传图片支持 JPG / PNG / WebP，居中裁切压缩为 256×256，不经过服务器

### 首用引导

- 6 步聚光灯引导，按“练习按钮 → 模块入口 → 今日安排 → 小津 → 数据中心 → 学习计划”顺序高亮
- 完成标记写入 `zhijin-tour-home`，仅首次出现
- 目标不可见时自动跳过该步，滚动与窗口变化实时跟随

### 登录 / 注册页

- 磨砂玻璃卡片 + 6 张行业实景背景轮播（8 秒切换，Ken Burns 缓慢缩放）
- 登录 / 注册切换、字段校验、错误提示、加载态
- 已登录状态卡片，直接进入自习室
- `login/api.js` 内置接口契约：`POST /auth/login`、`POST /auth/register`、`POST /auth/logout`、`GET /auth/me`、`POST /auth/forgot-password`；`apiBase` 留空时自动降级为本地模拟

## 运营中台

运营中台与前端功能一一对应，入口 `/admin`，使用内部账号登录（7 天会话）。

| 模块 | 能力 |
| --- | --- |
| 数据概览 | 题库总量、今日答题、今日活跃、平均正确率；7 / 14 / 30 天答题趋势；模块正确率；热门试卷；实时动态 |
| 题库管理 | 437 份分模块试卷；按模块、地区、年份、类型筛选与搜索；分页；行内上下架；试卷抽屉展示知识点分布与近 7 天练习量 |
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
| `zhijin-study-v1` | 答题记录、收藏、学习计划、每日目标、提醒 |
| `zhijin.auth.users` | 本地注册账号（口令哈希） |
| `zhijin.auth.user` / `zhijin.auth.token` | 当前登录用户与令牌 |
| `zhijin.avatar` | 当前头像类型（动物 ID / `custom`） |
| `zhijin.avatar.custom` | 自定义上传头像的压缩图片（DataURL） |
| `zhijin-tour-home` | 首用引导完成标记 |
| `zhijin.ops.session` | 运营中台登录会话（7 天） |
| `zhijin.ops.papers` | 运营端试卷上下架状态 |
| `zhijin.ops.plan` / `zhijin.ops.config` | 运营端计划模板与运营配置 |

表单与接口配置见 `login/api.js` 的 `CONFIG`：

```js
var CONFIG = {
  // 留空 = 本地模拟；填写后走真实接口
  apiBase: '',
  timeout: 12000,
  keys: { /* localStorage 键名 */ }
};
```

## 安全说明

- 登录口令在浏览器内以 SHA-256 摘要保存，仅用于本地模拟；正式环境必须由服务端使用 scrypt / bcrypt / argon2 存储。
- 运营中台账号校验在前端完成，只作为演示环境的访问门；生产环境需接入服务端鉴权与角色权限。
- 仓库不包含数据库凭据、Token 或密钥文件；示例配置中的 `apiBase` 默认为空。
- 运营中台的线上账号保存在未入库的 `admin/credentials.local.js`，代码仓仅保留 mock 演示账号（`demo / zhijin-demo`），演示账号不可用于线上环境。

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
