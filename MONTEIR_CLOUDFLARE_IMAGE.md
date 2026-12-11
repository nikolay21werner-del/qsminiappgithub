# Бесплатный пилот фотогенерации MONTEIR AI

FLUX.2 klein и FLUX.1 Schnell через Cloudflare Workers AI, без переноса чата.
Маршрут `/api/monteir/free-image` выключен без отдельного разрешения конфигурации.
В коде нет платных переключений, резервного провайдера и повторов запросов.
Для klein размер фиксирован: 1024×1024. Для Schnell используются размер по умолчанию и 4 шага. Обе модели принимают только текст, без загрузки фото.
Тестовый лимит — одна попытка владельца в сутки на один процесс; не публичная квота.

До запуска пользователь проверяет, что аккаунт Cloudflare на Workers Free,
без подключённой платной подписки и единого биллинга AI Gateway.
Затем на сервере Timeweb задаются `MONTEIR_CF_ACCOUNT_ID`, `MONTEIR_CF_IMAGE_TOKEN`
(токен не отправлять в чат и не сохранять в GitHub) и `MONTEIR_CF_IMAGE_OWNER`
(числовой ID Telegram только владельца). Лишь после проверки включается
`MONTEIR_CF_IMAGE_FREE=true`. Ключ чата не меняется.
Cloudflare останавливает запросы сверх общей квоты на Free.
Публичный доступ требует отдельной общей квоты, устойчивой к рестартам.

- [Модель](https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/)
- [Формат API](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/)
- [Квота](https://developers.cloudflare.com/workers-ai/platform/pricing/)

- [FLUX.1 Schnell](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)
