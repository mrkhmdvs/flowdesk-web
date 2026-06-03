# FlowDesk Web — живой дашборд DMS

Фронтенд, который показывает метрики из твоего сервера (Render) красиво и
обновляется сам каждые 2 минуты.

## Что показывает
- KPI: cycle time, p85, lead time, flow efficiency, throughput, WIP, застрявшие, прогноз
- Flow efficiency (работа против ожидания)
- Время по этапам
- Задачи по колонкам
- Нагрузку по людям
- Список залежавшихся задач (≥7 дней)

Данные берутся из `https://flowdesk-server.onrender.com/api/metrics`.
Если адрес сервера другой — поменяй константу `API` в начале `src/App.jsx`.

## Проверить локально
```bash
npm install
npm run dev
```
Откроется на http://localhost:5173

## Деплой на Vercel (бесплатно, без карты)
Способ через сайт, самый простой:
1. Залей эту папку в репозиторий GitHub (как делали с сервером):
   ```
   git init
   git add .
   git commit -m "flowdesk web"
   git branch -M main
   git remote add origin https://github.com/ТВОЙ-ЛОГИН/flowdesk-web.git
   git push -u origin main
   ```
2. Зайди на vercel.com → войди через GitHub
3. Add New → Project → выбери репозиторий flowdesk-web → Import
4. Vercel сам определит Vite. Framework Preset: Vite. Ничего менять не надо.
5. Deploy
6. Через минуту получишь адрес вида https://flowdesk-web-xxx.vercel.app — открывай, это твой живой дашборд.

## Важно про CORS
Сервер уже настроен принимать запросы откуда угодно (CORS_ORIGIN=*), так что
дашборд с Vercel сразу сможет читать данные. Если позже захочешь безопаснее —
поставь в переменной CORS_ORIGIN на Render точный адрес твоего Vercel-сайта.

## Первый заход медленный
Сервер на Render free «засыпает». Первый запрос дашборда после паузы грузится
~30-50 сек (увидишь надпись «Сервер просыпается»). Потом быстро.
