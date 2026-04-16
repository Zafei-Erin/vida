# Monorepo 脚手架设计

**日期：** 2026-04-16
**范围：** 搭建 React + Tailwind 前端、Hono + Node.js 后端的 pnpm monorepo 骨架，不含业务实现

## 背景

最终应用是一个 AI 情感陪伴类产品，前端包含两个主要组件：
1. 聊天 chatbot
2. 基于聊天中提取的用户情绪生成句子和卡片的展示页面

本次范围只搭建工程骨架，业务逻辑（LLM 接入、情绪提取、数据持久化、认证等）留到后续迭代。

## 工具链选型

| 维度 | 选择 |
|---|---|
| 包管理 | pnpm（纯 workspaces，不引 Turborepo） |
| 语言 | TypeScript |
| Node 版本 | 22 LTS |
| 前端构建 | Vite + @vitejs/plugin-react |
| 样式 | Tailwind v4（走 @tailwindcss/vite 插件） |
| 后端运行 | @hono/node-server |
| 后端开发 | tsx watch |
| 后端构建 | tsc |

### 主要取舍

- **不引 Turborepo**：两个 app 用 pnpm `-r --parallel` 足够；任务规模增长再加
- **不引 React Router**：两页先用状态切换
- **不引状态管理库**：组件本地 state + fetch 够了
- **不引数据库/ORM/认证**：业务未定，按需再加
- **走 Vite proxy 而非 CORS**：前端请求 `/api/*` 由 Vite 转发到 Hono

## 目录结构

```
test2/
├── apps/
│   ├── web/                  # React + Tailwind + Vite (TS)
│   │   ├── src/
│   │   │   ├── main.tsx
│   │   │   ├── App.tsx
│   │   │   ├── index.css     # @import "tailwindcss";
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   └── lib/
│   │   │       └── api.ts
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── api/                  # Hono + Node.js (TS)
│       ├── src/
│       │   ├── index.ts      # 启动 @hono/node-server
│       │   ├── app.ts        # 创建 Hono 实例，挂路由
│       │   ├── routes/
│       │   │   └── chat.ts
│       │   └── lib/
│       │       └── env.ts
│       ├── tsconfig.json
│       ├── .env.example
│       └── package.json
├── package.json              # 根 workspace
├── pnpm-workspace.yaml
├── tsconfig.base.json        # 两个 app 继承
├── .gitignore
├── .nvmrc                    # Node 22
└── README.md
```

## 根目录配置

### pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
```

### 根 package.json

```json
{
  "name": "test2",
  "private": true,
  "scripts": {
    "dev": "pnpm -r --parallel dev",
    "build": "pnpm -r build",
    "dev:web": "pnpm --filter web dev",
    "dev:api": "pnpm --filter api dev",
    "typecheck": "pnpm -r typecheck"
  },
  "devDependencies": {
    "typescript": "^5.x"
  },
  "packageManager": "pnpm@9.x"
}
```

### tsconfig.base.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true
  }
}
```

## apps/web（前端）

### 依赖

- `react`、`react-dom`
- `vite`、`@vitejs/plugin-react`
- `tailwindcss`（v4）、`@tailwindcss/vite`
- `typescript`、`@types/react`、`@types/react-dom`

### vite.config.ts

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
```

### Tailwind v4 入口（src/index.css）

```css
@import "tailwindcss";
```

主题/自定义走 CSS `@theme { ... }` 块，不再需要 `postcss.config.js`。

## apps/api（后端）

### 依赖

- `hono`
- `@hono/node-server`
- `tsx`（开发）
- `typescript`

### src/index.ts

```ts
import { serve } from '@hono/node-server';
import { app } from './app.js';

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, ({ port }) => {
  console.log(`api listening on http://localhost:${port}`);
});
```

### src/app.ts

路由与中间件**分开注册**（不链式串联），便于增删与阅读：

```ts
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { chat } from './routes/chat.js';

export const app = new Hono();

app.use(logger());

app.get('/api/health', (c) => c.json({ ok: true }));

app.route('/api/chat', chat);
```

说明：
- `/api/health` 是健康检查接口，用于探活
- `/api/chat` 挂载 `routes/chat.ts` 导出的子路由实例，便于分文件组织
- 所有路由统一挂在 `/api` 前缀下，与 Vite proxy 对齐
- 导出 `app` 实例方便后续测试（`app.request()` 不需起服务器）

### package.json scripts

```json
{
  "dev": "tsx watch src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js"
}
```

## 本地开发流程

1. `pnpm install`
2. `pnpm dev` 并行启动前后端
   - Vite → `http://localhost:5173`
   - Hono → `http://localhost:3000`
   - 浏览器访问 5173，`/api/*` 由 proxy 转发
3. 前端改动走 Vite HMR
4. 后端改动由 tsx watch 自动重启

## 生产构建（后续细化）

- `pnpm build` 产出 `apps/web/dist`（静态文件）和 `apps/api/dist`（Node 产物）
- 部署拆开：web 走 CDN/静态托管，api 走 Node 服务器

## .gitignore 要点

```
node_modules
dist
.env
.env.local
.DS_Store
```

## 代码风格约定

- Hono 路由/中间件**分开注册**，不链式串联
- 两个 app 均为 ESM（`"type": "module"`）
- 相对 import 带 `.js` 后缀（TS 编译到 ESM 的要求）
