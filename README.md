# MAI Losts — бэкенд

Стек: ASP.NET Core (.NET 10), EF Core, SQL Server LocalDB, BCrypt.Net-Next, MailKit, Swagger.

## Запуск

1. Открыть `MAI_Losts.slnx` в Visual Studio.
2. Настроить секреты: ПКМ по проекту `MAI_Losts_API` → «Управление секретами пользователя».
   ```json
   {
     "Smtp": {
       "User": "ящик@yandex.ru",
       "Password": "пароль-приложения"
     }
   }
   ```
   Требования к ящику Яндекса:
   - пароль приложения типа «Почта» (Яндекс ID → «Пароли приложений»);
   - включён доступ «Почтовые программы» (IMAP) в настройках почты.
3. Создать базу: Консоль диспетчера пакетов, проект по умолчанию — `MAI_Losts_Infrastructure`.
   ```
   Update-Database
   ```
4. Запуск — F5. Swagger: `http://localhost:5075/swagger`.

## Миграции

Папку `Migrations` не удалять.

Изменение модели:
```
Add-Migration <Название>
Update-Database
```

Пересоздание базы (данные удаляются):
```
Drop-Database
Update-Database
```

## API

### `/api/Post`

| Метод | Описание |
|---|---|
| `POST CreatePost` | Создание поста |
| `GET GetPosts` | Список постов, сортировка по дате создания (новые первыми). Необязательные фильтры: `Id` (автор), `type`, `status`, `category`, `location` (подстрока), `FoundAt` (день) |
| `GET GetPost` | Пост по id |
| `GET GetPostCreator` | Автор поста: id, ник, почта, роль |
| `PUT ChangePost` | Изменение текстового поля: `Title`, `PostContent`, `ImageUrl`, `Location`, `StorageLocation` |
| `PUT ChangePostsType` | Изменение типа |
| `PUT ChangePostCategory` | Изменение категории |
| `PUT ChangePostStatus` | Изменение статуса |
| `PUT ChangePostDate` | Изменение даты потери/находки |
| `DELETE DeletePost` | Удаление поста |
| `DELETE DeleteAllPosts` | Удаление всех постов (только для разработки) |

### `/api/User`

| Метод | Описание |
|---|---|
| `POST CreateUser` | Регистрация |
| `POST Login` | Вход. Ответ: id, ник, роль. Ошибка — 401 |
| `POST SendEmail` | Отправка 6-значного кода на почту. Срок действия — 5 минут |
| `POST CheckCode` | Проверка кода. Код одноразовый |
| `GET GetUser` | Пользователь по id |
| `GET GetAllUsers` | Все пользователи |
| `GET GetUserPosts` | Посты пользователя |
| `PUT UpdateUsername` | Смена ника |
| `PUT UpdatePassword` | Смена пароля |
| `PUT UpgradeRole` | Смена роли |
| `DELETE DeleteUser` | Удаление пользователя вместе с постами |
| `DELETE DeleteAllUsers` | Удаление всех пользователей (только для разработки) |

## Ограничения полей

| Поле | Ограничение |
|---|---|
| Пароль | 8–20 символов, хранится в виде bcrypt-хеша |
| Ник | до 20 символов, не уникален |
| Почта | до 100 символов, уникальна, приводится к нижнему регистру |
| Заголовок поста | до 100 символов |
| Описание поста | до 500 символов |
| Место / место хранения | до 200 символов |
| Ссылка на фото | до 500 символов |

Enum передаются строками (`Lost`, `Found`, `Keys`, `Bags` и т. д.). Даты — в UTC, формат `2026-11-10T14:00:00Z`.

## Известные ограничения

- Отсутствует авторизация по токенам: изменение и удаление данных доступно без проверки владельца.
- `DeleteAllPosts`, `DeleteAllUsers`, `UpgradeRole` открыты без ограничений.
- Количество попыток ввода кода подтверждения не ограничено.

## Ошибки

| Ошибка | Причина / решение |
|---|---|
| `535 5.7.8 ... does not have access rights to this service` | Не включены «Почтовые программы» в Яндекс Почте или неверный пароль приложения |
| Таймаут на `ConnectAsync` | Порт 465 заблокирован в сети |
| `There is already an object named ...` при `Update-Database` | `Drop-Database`, затем `Update-Database` |
| 500 с `IX_Users_Email` | Дубликат почты, не пойманный проверкой |
