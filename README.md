# 学籍在校证明审批系统（Online Approval）

学籍在校证明的三级审批系统：辅导员填报学生学籍信息 → 二级学院老师二审 → 教务处终审归档 → 按模板开具带水印的在校证明。

- **前端**：Vue 3 + Vite + Vue Router + Axios
- **后端**：Node.js（Express）+ mysql2
- **数据库**：MySQL，账号 root / 密码 cby139567（本地 127.0.0.1:3306）

## 审批流程

```
辅导员填报（学号/姓名/班级/身份证号/籍贯）
        ↓ 提交
二级学院老师二审（通过 → 进入终审；驳回 → 流程结束）
        ↓ 通过
教务处终审（通过 → 归档；驳回 → 流程结束）
        ↓ 归档
按模板开具学籍在校证明（带"学籍证明专用"水印 + 电子印章，可打印）
```

## 目录结构

```
C:\cby\Online Approval\
├── README.md
├── server\            # 后端（Express + MySQL，端口 3000）
│   ├── src\
│   │   ├── index.js          # 服务入口
│   │   ├── db.js             # MySQL 连接池
│   │   ├── auth.js           # 令牌签名 / 校验 / 密码哈希（scrypt）
│   │   ├── async-handler.js  # async 路由异常捕获
│   │   ├── schema.sql        # 建库建表 + 演示账号（直接导入本机 MySQL）
│   │   └── routes\
│   │       ├── auth.js       # 登录接口
│   │       ├── certificates.js # 填报 / 列表 / 详情 / 两级审核
│   │       └── admin.js      # 管理员账号管理（批量增删）
│   ├── .env                  # 数据库与端口配置
│   └── package.json
└── web\              # 前端（Vue 3 + Vite，端口 5173）
    ├── src\
    │   ├── api\index.js      # Axios 实例（自动带令牌）
    │   ├── store.js          # 登录状态 + 角色
    │   ├── router.js         # 路由 + 登录/角色守卫
    │   ├── App.vue
    │   └── views\
    │       ├── Login.vue          # 登录页
    │       ├── CertList.vue      # 学籍证明申请列表（按状态筛选）
    │       ├── CertForm.vue      # 辅导员填报学籍信息
    │       ├── CertDetail.vue    # 详情 + 两级审核操作
    │       ├── CertificatePrint.vue # 带水印的在校证明模板（可打印）
    │       └── AdminAccounts.vue  # 管理员账号管理（批量增删）
    └── package.json
```

## 启动步骤

### 1. 初始化数据库（首次运行或升级表结构）

使用本机 MySQL 直接导入 `server\schema.sql`，无需运行 Node 脚本：

```powershell
cd "C:\cby\Online Approval\server"
mysql -u root -p --default-character-set=utf8mb4 < schema.sql
```

也可以直接用 Navicat / MySQL Workbench 打开并执行 `server\schema.sql`。

脚本会创建数据库 `approval_db`、三张表（`users` / `certificate_requests` / `review_records`）并写入演示账号；重复执行会重建表并清空原有数据。

### 2. 启动后端（端口 3000）

```powershell
cd "C:\cby\Online Approval\server"
npm start          # 或 npm run dev（文件改动自动重启）
```

### 3. 启动前端（端口 5173）

```powershell
cd "C:\cby\Online Approval\web"
npm run dev
```

浏览器打开 <http://localhost:5173>。开发模式下 Vite 已配置 `/api` 代理到 `http://localhost:3000`，无跨域问题。

### 构建生产包

```powershell
cd "C:\cby\Online Approval\web"
npm run build      # 产物在 web\dist
```

## 演示账号

| 用户名 | 密码 | 角色 | 权限 |
|---|---|---|---|
| counselor | counselor123 | 辅导员 | 填报学籍信息 |
| college | college123 | 二级学院老师 | 学院二审 |
| academic | academic123 | 教务处 | 终审 + 归档 |
| admin | admin123 | 管理员 | 全部权限 |

## 主要接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查 |
| POST | `/api/auth/login` | 登录，返回令牌 |
| POST | `/api/auth/change-password` | 登录用户修改自己的密码 |
| GET | `/api/certificates?status=pending_college` | 申请列表（可按状态筛选） |
| POST | `/api/certificates` | 辅导员填报学籍信息（含身份证格式校验） |
| GET | `/api/certificates/:id` | 申请详情（含两级审核记录） |
| POST | `/api/certificates/:id/review` | 审核：依据当前状态自动判定层级（学院/教务处）与所需角色 |
| GET | `/api/admin/users?role=college` | 管理员查看二级学院/教务处账号 |
| POST | `/api/admin/users/batch` | 管理员批量新增二级学院/教务处账号 |
| DELETE | `/api/admin/users/batch` | 管理员批量删除账号（软删除，保留审核历史） |

除登录和健康检查外，所有接口需在请求头携带 `Authorization: Bearer <token>`，令牌有效期 8 小时。

## 业务规则（后端强制校验）

- 只有辅导员能填报；学号、姓名、班级、身份证号、籍贯均必填，身份证号须为 18 位
- 学院只能审核 `pending_college` 状态的申请；教务处只能审核 `pending_academic` 状态
- 学院通过后流转到教务处终审；教务处通过后归档，任何层级驳回则流程结束
- 归档时自动生成唯一证明编号（`cert_no`，格式 `XJ + 年份 + 6 位申请ID`），只有已归档申请可开具证明
- 审核过程使用数据库事务 + 行锁，避免并发重复审核
- 管理员可批量新增/删除二级学院老师、教务处老师账号；删除采用软删除，不影响历史审核记录

## 配置

数据库连接信息在 `server\.env`（该文件不会被提交到仓库）。首次运行请复制模板并填写本机 MySQL 密码：

```powershell
cd "C:\cby\Online Approval\server"
Copy-Item .env.example .env
```

```
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的本机MySQL密码
DB_NAME=approval_db
TOKEN_SECRET=请修改为随机字符串
```

> 生产环境请务必修改 `TOKEN_SECRET`。密码已使用 scrypt 加盐哈希存储，令牌带 8 小时有效期。
