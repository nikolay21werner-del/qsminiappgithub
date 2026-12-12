# Фотостудия MONTEIR AI: план запуска

## Что видно у Matrix AI

По [публичным постам Matrix AI](https://telemoon.app/ru/channel/matrixai_channel/posts): подборки готовых образов, генерация по тексту и по фото с GPT Image 2, редактирование с Nano Banana 3, анимация фото, видеотренды и реферальные ссылки. В анонсе названы MAGI 2 и HappyWan. Внутренний каталог и условия партнёрской программы не проверены. Переносим сценарии, а не чужие изображения, тексты или закрытый код.

## Что делаем и как принимаем

1. **FLUX: фото по описанию, пилот для владельца.** Timeweb, Ambitious Smew, ветка `deploy/timeweb-nexus`. После выкладки проверить чат и доступность нового маршрута без вызова модели. Проверить тариф [Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) и добавить серверные настройки по [официальной инструкции](https://developers.cloudflare.com/workers-ai/get-started/rest-api/). Только один текстовый тест без личного снимка. Готово, когда Telegram показывает результат, квота ограничивает повтор и не происходит платного переключения.
2. **Свои фотошаблоны → промпт → результат.** Первые карточки: портрет у окна с инеем, ночной город в снегу, студийный портрет с золотыми огнями. Один тап подставляет промпт без отправки; пользователь его редактирует, видит модель и лимит, затем явно запускает. Результат можно скачать. Нужны состояния ожидания, исчерпанной квоты и повтора только по действию пользователя.
3. **Фото по фото.** Добавить предпросмотр, удаление выбранного файла, выбор формата и согласие на передачу конкретному провайдеру. Проверка типа и размера на сервере, лимит до отправки, минимальное хранение. Начать с замены фона на тестовом изображении. Подготовленные Nano Banana 3 и GPT Image 2 сейчас умеют только запрос по тексту на уровне модуля; платные вызовы не включать без отдельного согласия и подтверждения цены.
4. **Для всех посетителей.** После теста: общий и личный лимиты в надёжном хранилище, проверка Telegram-подписи, отсутствие повторного заказа при двойном тапе, отдельный аккаунт для проверки. При исчерпании квоты показывать понятный статус вместо платного запроса.
5. **Позже:** видео, очередь долгих задач, история генераций, рефералка и оплата. Не подключать на нулевом бюджете. Для цифровых услуг внутри Mini App сверить [правила Telegram Stars](https://core.telegram.org/bots/payments-stars).

Чат Timeweb в рамках этой работы не меняется. Никаких ключей в GitHub, коде веб-страницы или переписке.

## Public text-to-image pilot
Set MONTEIR_CF_IMAGE_FREE=true and MONTEIR_CF_IMAGE_PUBLIC=true only on verified Workers Free with no paid fallback. Requires existing MONTEIR_CF_ACCOUNT_ID and MONTEIR_CF_IMAGE_TOKEN plus MONTEIR_BOT_TOKEN; no owner ID required. Uses only FLUX.1 Schnell. One attempt per verified Telegram user per UTC day, five attempts per server process per day; process restarts reset this app-level counter, so Workers Free's account-wide cap is the hard spending protection. Only typed prompts, no uploaded photos. Disable MONTEIR_CF_IMAGE_FREE to stop. Verify one benign actual request through Telegram after the deploy.
