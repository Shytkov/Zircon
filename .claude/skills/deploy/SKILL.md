---
name: deploy
description: Push local main to GitHub, which publishes the site on Vercel. Only the user starts it by typing /deploy.
disable-model-invocation: true
---

# /deploy — публикация сайта

Пуш `main` в `origin` (GitHub) сразу запускает деплой на Vercel. Это единственный способ пушить в этом проекте.

1. Перейди в основной checkout (`D:\Projects\Zirkon`), не в worktree задачи.
2. Проверь состояние:
   - текущая ветка — `main`; если нет — остановись и скажи об этом;
   - `git status --short` — если есть незакоммиченные изменения, остановись и перечисли их: они в деплой не попадут, пусть пользователь решит;
   - `git fetch origin`, затем `git status -sb`: если `main` отстаёт от `origin/main` или разошёлся с ним — остановись и объясни, ничего не перезаписывай (никаких `--force`).
   - `git worktree list` — если есть worktree задач с невлитыми коммитами, упомяни их (в деплой они не попадут).
3. Прогони `npm run verify` (если нет `node_modules` или Playwright — сначала `npm install`). Если что-то упало — **не пушь**: покажи, что именно упало, и закончи.
4. Покажи, что уйдёт на сайт: `git log --oneline origin/main..main`. Если список пуст — скажи «нечего деплоить» и закончи.
5. `git push origin main`.
6. Сообщи результат: какие коммиты опубликованы; Vercel соберёт сайт за 1–2 минуты.
