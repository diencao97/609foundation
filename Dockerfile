FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
COPY . .
RUN mkdir -p data
ENV NODE_ENV=production
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["node", "server.js"]
