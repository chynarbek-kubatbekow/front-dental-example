# Деплой фронтенда на Render

1. Загрузите папку `front-fundament` в отдельный GitHub-репозиторий.
2. В Render выберите **New → Blueprint** и подключите репозиторий.
3. При запросе `VITE_API_URL` укажите публичный адрес backend с `/api`, например:
   `https://fundament-api.onrender.com/api`.
4. После появления адреса frontend добавьте его в переменные backend:
   `CORS_ALLOWED_ORIGINS=https://fundament-web.onrender.com`
   `CSRF_TRUSTED_ORIGINS=https://fundament-web.onrender.com`
5. Выполните новый deploy backend, затем frontend.

`render.yaml` устанавливает зависимости, запускает production-сборку Vite,
публикует каталог `dist` и добавляет SPA rewrite на `index.html`.
