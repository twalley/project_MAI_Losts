-- ===== очистка =====
DELETE FROM Posts;
DELETE FROM Users;
DBCC CHECKIDENT ('Posts', RESEED, 0);
DBCC CHECKIDENT ('Users', RESEED, 0);

-- ===== пользователи =====
-- пароли пока открытым текстом, т.к. хеширования ещё нет
INSERT INTO Users (UserName, Email, PasswordHash, Role, CreatedAt) VALUES
(N'admin',    N'admin@example.com',  N'Admin1234!', N'Admin', DATEADD(day, -30, SYSUTCDATETIME())),
(N'anna_k',   N'anna@example.com',   N'Test1234!',  N'User',  DATEADD(day, -25, SYSUTCDATETIME())),
(N'dima_s',   N'dima@example.com',   N'Test1234!',  N'User',  DATEADD(day, -22, SYSUTCDATETIME())),
(N'masha_p',  N'masha@example.com',  N'Test1234!',  N'User',  DATEADD(day, -21, SYSUTCDATETIME())),
(N'kirill_v', N'kirill@example.com', N'Test1234!',  N'User',  DATEADD(day, -18, SYSUTCDATETIME())),
(N'olya_m',   N'olya@example.com',   N'Test1234!',  N'User',  DATEADD(day, -15, SYSUTCDATETIME()));

-- ===== посты =====
-- автор ищется по нику, поэтому не важно, какие id получили юзеры
INSERT INTO Posts (PostedUserId, Type, Title, PostContent, Category, Location,
                   LostOrFoundAt, ImageUrl, StorageLocation, Status, CreatedAt)
SELECT u.UserId, v.Type, v.Title, v.PostContent, v.Category, v.Location,
       DATEADD(hour, -3, DATEADD(day, -v.DaysAgo, SYSUTCDATETIME())),
       NULL, v.StorageLocation, v.Status,
       DATEADD(day, -v.DaysAgo, SYSUTCDATETIME())
FROM (VALUES
 (N'anna_k',   N'Lost',  N'Чёрный рюкзак Xiaomi',            N'Оставила в аудитории 3-412 после пары, внутри тетради и зарядка от телефона', N'Bags',        N'3 корпус',                    1,  NULL,                          N'Active'),
 (N'dima_s',   N'Found', N'Найден чёрный рюкзак',            N'Лежал под партой в аудитории 3-412, внутри тетради',                          N'Bags',        N'3 корпус',                    1,  N'Вахта 3 корпуса',            N'Active'),
 (N'kirill_v', N'Lost',  N'Ключи с брелоком-самолётиком',    N'Связка из трёх ключей, брелок в виде самолёта',                               N'Keys',        N'Общежитие №4',                3,  NULL,                          N'Active'),
 (N'masha_p',  N'Found', N'Связка ключей',                   N'Нашла на лестнице между 3 и 4 этажом, три ключа и брелок',                    N'Keys',        N'Общежитие №4',                2,  N'Комната 512, общежитие №4',  N'Active'),
 (N'olya_m',   N'Lost',  N'Студенческий билет',              N'Студенческий билет группы М8О-101БВ-26, в прозрачной обложке',                N'Documents',   N'ГУК',                         5,  NULL,                          N'Active'),
 (N'admin',    N'Found', N'Пропуск МАИ',                     N'Найден пропуск у турникетов на главном входе',                                N'Documents',   N'ГУК, главный вход',           4,  N'Охрана ГУКа',                N'Active'),
 (N'anna_k',   N'Lost',  N'Беспроводные наушники',           N'Белые наушники в белом кейсе, потеряла во время обеда',                       N'Electronics', N'Столовая ГУКа',               6,  NULL,                          N'Returned'),
 (N'dima_s',   N'Found', N'Наушники в белом кейсе',          N'Лежали на столе у окна',                                                      N'Electronics', N'Столовая ГУКа',               6,  N'Касса столовой',             N'Returned'),
 (N'masha_p',  N'Lost',  N'Синий зонт',                      N'Складной синий зонт, оставила в гардеробе',                                   N'Other',       N'Библиотека',                  8,  NULL,                          N'Active'),
 (N'kirill_v', N'Found', N'Чёрная куртка',                   N'Висела в гардеробе после закрытия корпуса',                                   N'Clothes',     N'24 корпус',                   9,  N'Гардероб 24 корпуса',        N'Active'),
 (N'dima_s',   N'Lost',  N'Телефон Samsung в синем чехле',   N'Выпал из кармана в раздевалке, на экране трещина',                            N'Electronics', N'Спорткомплекс',               2,  NULL,                          N'Active'),
 (N'olya_m',   N'Found', N'Банковская карта',                N'Карта лежала возле банкомата',                                                N'Documents',   N'1 корпус',                    0,  N'Деканат 1 корпуса',          N'Active'),
 (N'olya_m',   N'Lost',  N'Серый шарф',                      N'Длинный серый вязаный шарф',                                                  N'Clothes',     N'Спорткомплекс, раздевалка',   12, NULL,                          N'Closed'),
 (N'dima_s',   N'Lost',  N'Флешка 64 ГБ с курсовой',         N'Чёрная флешка Kingston, очень нужна, там курсовая',                           N'Electronics', N'Компьютерный класс, 3 корпус', 4, NULL,                          N'Active'),
 (N'masha_p',  N'Found', N'Тетрадь по матанализу',           N'Зелёная тетрадь в клетку, подписана только группа',                           N'Other',       N'Аудитория 4-305',             1,  N'На столе преподавателя',     N'Active'),
 (N'anna_k',   N'Found', N'Коричневый кошелёк',              N'Внутри скидочные карты, денег нет',                                           N'Bags',        N'Общежитие №2',                10, N'Вахта общежития №2',         N'Returned'),
 (N'kirill_v', N'Lost',  N'Очки в чёрном футляре',           N'Очки для зрения, футляр на магните',                                          N'Other',       N'Библиотека, читальный зал',   0,  NULL,                          N'Active'),
 (N'admin',    N'Found', N'Зарядка для ноутбука',            N'Зарядка Lenovo, осталась в розетке',                                          N'Electronics', N'Библиотека, читальный зал',   3,  N'Стойка библиотекаря',        N'Active'),
 (N'olya_m',   N'Lost',  N'Синий рюкзак с нашивками',        N'Рюкзак с нашивками-планетами, внутри ноутбук',                                N'Bags',        N'Общежитие №4',                14, NULL,                          N'Active'),
 (N'masha_p',  N'Lost',  N'Паспорт в обложке',               N'Паспорт в красной кожаной обложке',                                           N'Documents',   N'Столовая ГУКа',               20, NULL,                          N'Returned')
) AS v(UserName, Type, Title, PostContent, Category, Location, DaysAgo, StorageLocation, Status)
JOIN Users u ON u.UserName = v.UserName;

-- проверка
SELECT COUNT(*) AS UsersCount FROM Users;
SELECT COUNT(*) AS PostsCount FROM Posts;