# v23 Assessment — предварительная сборка, не этап 15
Изменены talent/index.html, talent/js/modules/organization/xlsx-reader.js; добавлены assessment/assessment-core.js, assessment/assessment-materials.js, talent/tests/assessment-core.test.js. Восстановлены отсутствовавшие тесты из Alpha 3.
В существующем разделе оценки добавлена ссылка на импорт черновиков двух книг, чтение именованных листов, базовая проверка ID, контроль SHA-256 и история версий. Формулы 180/360 и GAP реализованы как независимое ядро, пока не связанное с кампаниями. 10 проверок ядра прошли. Полная браузерная проверка не проводилась. Сопоставление профилей, публикация, анкеты, профессиональный движок, экспертная проверка, отчёты и интеграция не завершены. Импорт реальных книг в браузере не проверен. Только DEMO: LocalStorage не обеспечивает конфиденциальность. Не использовать реальные ответы или ключи. Существующие исходники и учебные материалы сохранены, Git-история и XLSX исключены из архива. Версия package.json оставлена исходной, чтобы не выдавать сборку за релиз.

## npm test
```

> fl-talent-enterprise-demo@22.0.0-rc.1 test
> node talent/tests/analytics.test.js && node talent/tests/learning-v18.test.js && node talent/tests/enterprise-v20.test.js && node talent/tests/employee-import.test.js && node talent/tests/employee-presentation.test.js && node talent/tests/shared-storage.test.js

PASS: KPI, уникальность, пустые данные, статусы, подразделение, совместные фильтры, поиск, границы периода
PASS v19: independent unit/type/category, actual vs assigned coverage
PASS: rules, optional blocks, score, NPS/CSAT, response rate, budget
PASS v20 core
PASS employee import
PASS demo archive and current eligibility
PASS employee presentation
PASS shared storage conflict and corrupt data protection

```
