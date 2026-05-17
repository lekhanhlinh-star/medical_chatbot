FROM node:18-alpine

WORKDIR /app

# Cài dependencies hệ thống
RUN apk add --no-cache bash git openssh-client python3 build-base

# Copy package files
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Expose dev server port
EXPOSE 3000

# Chạy dev server
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
