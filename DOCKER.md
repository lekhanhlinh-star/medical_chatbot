# Dockerizing the frontend

Build the production image (PowerShell):

```powershell
docker build -t chatbot-frontend:latest .
```

Run with Docker (map port 3000 -> 80):

```powershell
docker run -p 3000:80 --rm chatbot-frontend:latest
```

Or use docker-compose:

```powershell
docker-compose up --build
```

Notes:
- The app is built in a multi-stage Dockerfile (Node build -> nginx serve).
- If you need live development with Vite, prefer running `npm run dev` locally instead of Docker.
