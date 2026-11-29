# 在线问卷调查系统

一个可在手机（安卓/iOS）和电脑浏览器上使用的在线问卷系统。填写者匿名填写姓名和年龄，数据实时汇总到后台，管理员登录后可实时查看并导出 CSV。

## 技术栈

- 前端：React + Vite
- 后端/数据库：Supabase（免费云端服务，含数据库、登录、实时推送）
- 页面：`/` 填写页，`/admin` 管理后台

## 一、本地运行

1. 安装 Node.js（首次使用，若已装可跳过）
2. 在项目目录执行：
   ```
   npm install
   npm run dev
   ```
3. 浏览器打开终端里显示的地址（通常是 http://localhost:5173）

## 二、配置 Supabase（连接云端数据库）

1. 注册并登录 [supabase.com](https://supabase.com)（免费）
2. 创建一个新项目（New project），记下项目密码
3. 打开 **SQL Editor**，粘贴并运行 `supabase/schema.sql` 里的全部内容（会自动建表、开启权限和实时订阅）
4. 创建管理员账号：**Authentication → Users → Add user**，填入邮箱和密码（这就是你登录后台用的账号）
5. 打开 **Project Settings → API**，复制 **Project URL** 和 **anon public key**
6. 复制 `.env.example` 为 `.env`（项目里已有一个空的 `.env`），填入上面两个值：
   ```
   VITE_SUPABASE_URL=https://你的项目.supabase.co
   VITE_SUPABASE_ANON_KEY=你的anon key
   ```
7. 重启 `npm run dev`，即可开始填写和查看数据

## 三、部署上线（让其他人也能访问）

1. 把项目推到 GitHub（可选）
2. 在 [vercel.com](https://vercel.com) 导入该项目，构建命令 `npm run build`，输出目录 `dist`
3. 在 Vercel 的 Environment Variables 里填入 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_ANON_KEY`
4. 部署后获得公网网址，任何人都可打开填写；你访问 `/admin` 登录查看数据

> 提示：Supabase 后台自带的 **Table Editor** 也能直接实时查看 `responses` 表并导出 CSV，无需写代码。
