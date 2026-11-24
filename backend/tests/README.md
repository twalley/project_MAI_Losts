# Проверка API на отдельной базе

Нужны .NET SDK 10 и Python 3. Тест сам меняет время одноразовых кодов в SQLite, поэтому запускать только на одноразовых тестовых данных

Первый терминал, из папки бэкенда:

```bash
ASPNETCORE_ENVIRONMENT=Development \
DataDirectory=/tmp/mai-integration-data \
AdminEmails__0=moderator@mai.education \
RateLimits__AuthPerMinute=200 \
dotnet run --project MyProject_API --configuration Release --no-launch-profile --urls http://127.0.0.1:5080
```

Если порт занят обычным локальным запуском, сначала остановить его. Путь тестовой базы должен отличаться от рабочей `data`

Второй терминал:

```bash
python3 tests/upstream_integration.py --data-directory /tmp/mai-integration-data
```

Тестовые аккаунты и пароль используются только в одноразовой тестовой базе; их нельзя применять для настоящей модерации. Проверка фотографии использует JPEG-фикстуру в `tests/fixtures`

Набор запускает исходные проверки и дополнительные сценарии нового API: страницы без дублей, сортировка, поиск на русском, границы дат по Москве, описание до 2000 символов, Accessories, приватные разделы и маршруты бэкендера. Тест может повторно использовать свою тестовую базу
