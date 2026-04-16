# test2

Monorepo 骨架：React + Tailwind 前端 + Hono + Node 后端。

## 结构

```
apps/
  web/   # React + Tailwind + Vite (TS)
  api/   # Hono + Node.js (TS)
```

## 要求

- Node >= 22（见 `.nvmrc`）
- pnpm >= 10

## 常用命令

```bash
pnpm install          # 安装所有 workspace 依赖

pnpm dev              # 并行启动前后端
pnpm dev:web          # 只启前端 (http://localhost:5173)
pnpm dev:api          # 只启后端 (http://localhost:3000)

pnpm build            # 构建所有 app
pnpm typecheck        # 类型检查
```

开发时浏览器访问 `http://localhost:5173`，`/api/*` 请求会由 Vite proxy 转发到后端。

## 设计文档

见 `docs/plans/2026-04-16-monorepo-scaffold-design.md`。
