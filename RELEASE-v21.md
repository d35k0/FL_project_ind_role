# FL Talent Enterprise v21.0 RC1

Сборка-кандидат, не финальная приёмка. База v20.3 + импорт v20.4.

## Выполнено
- Импорт XLSX первого листа, 7 полей, группировка по отделам, предварительный просмотр, повторное обновление по табельному номеру.
- Опциональная архивация исходных DEMO-записей без табельных номеров, без удаления связей; администратор сохраняет доступ. Архивные записи исключены из главного реестра и текущего KPI, но не гарантированно из всех legacy-отчётов.
- Единая функция persist с явными hooks вместо двух обёрток; ключ LocalStorage сохранён.
- Единый подключаемый CSS (исходный каскад сохранён, дубли правил ещё не устранены). Фильтры 34px.
- Основной KPI охват назначениями; текущая выборка исключает архив, увольнение, декрет и длительное отсутствие.
- Сохранены три пространства, GitHub Actions и исходные материалы.

## Проверки
- npm test: PASS, включая архивацию и импорт.
- npm run test:browser: PASS (4 сценария, inline).
- npm run test:integration:inline: PASS.
- npm run test:integration: BLOCKED — Chromium ERR_BLOCKED_BY_ADMINISTRATOR на localhost.
- Реальная загрузка XLSX через UI и три разрешения отдельно не проверены.

## Не закрыто
Полная бизнес-модульная консолидация, удаление дублирующих CSS и глобальных UI-обёрток, единый финансовый реестр, исторические срезы, расширенная аналитика рисков, версии опросов, связанные входные/итоговые тесты, полная интеграция компетенций и ИПР, единая навигация, миграционная приёмка JSON, автоматическое назначение руководителей/аккаунтов. XLS не поддерживается. Новые сотрудники требуют ручной настройки ролей. Реальные ПДн в DEMO не защищены.

## Файлы изменённые или новые относительно v20.3
- `package-lock.json`
- `package.json`
- `talent/css/design-system.css`
- `talent/index.html`
- `talent/js/core/analytics.js`
- `talent/js/enterprise-v17.js`
- `talent/js/legacy/app.js`
- `talent/js/modules/learning/enterprise-v18.js`
- `talent/js/modules/organization/employee-import-ui.js`
- `talent/js/modules/organization/employee-import.js`
- `talent/js/modules/organization/xlsx-reader.js`
- `talent/js/workspaces/enterprise-v20.js`
- `talent/tests/employee-import.test.js`
- `RELEASE-v21.md`
