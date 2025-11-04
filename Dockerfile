# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package*.json
COPY package*.json ./

# Cài dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Chạy app
CMD ["npm", "start"]