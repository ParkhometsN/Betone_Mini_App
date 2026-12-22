# Betone_Mini_App

Демо BETONE для @BetoneBarbershopApp_bot. Хостинг https://app8910964863.tgcloud.ai/
Откройте через меню бота для доступа к функциям Telegram.

- src и public — интерфейс и медиа. Данные филиалов из снимка сайта от 13 декабря 2026 года.
- tgcloud/handlers — команды, ссылки на подарки и купоны, справка.
- tgcloud/endpoints — запросы приложения с проверенным Telegram ID.
- tgcloud/schema.js — таблицы wallets и gifts. Подарочная ссылка работает 30 дней.
- deploy — прежняя версия Python для справки. В облаке не запускается.

Node 24. Установка через npm ci, сборка через npm run build.
Для публикации выполните npx tgcloud login, npx tgcloud fetch, npx tgcloud status и npm run deploy.
Изменения схемы применяются отдельно через npx tgcloud migrate.
Не добавляйте .tgcloud в Git.

Записи и принятые сертификаты хранятся на устройстве. Реальной оплаты и бронирования нет.
