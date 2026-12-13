# ===== 构建阶段 =====
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
# 固定 pnpm 主版本，避免 corepack 在无 packageManager 字段时行为不一致
RUN npm install -g pnpm@12 && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# ===== 运行阶段：Nginx 静态托管 + 反向代理 =====
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
