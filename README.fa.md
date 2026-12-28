<div dir="rtl" lang="fa">

# مستر لیگ مجازی

[English](README.md) · **فارسی**　 |　 [گالری](docs/gallery.md) · [معماری و مسیر کد](docs/architecture.md) · [راه‌اندازی](#setup) · [آزمون‌ها](#tests)

برای هر باشگاه بازیکن جذب کنید، برنامهٔ رفت‌وبرگشت بسازید و نتیجهٔ بازی‌ها را در جدول لیگ دنبال کنید. نسخهٔ اندروید با Capacitor از همین رابط وب ساخته می‌شود.

![Django](https://img.shields.io/badge/Django-11563D?style=flat&logo=django&logoColor=white) ![React](https://img.shields.io/badge/React-17526A?style=flat&logo=react&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-335E84?style=flat&logo=postgresql&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-AD302A?style=flat&logo=redis&logoColor=white) ![Celery](https://img.shields.io/badge/Celery-417327?style=flat&logo=celery&logoColor=white) ![Capacitor](https://img.shields.io/badge/Capacitor-226CAA?style=flat&logo=capacitor&logoColor=white)

**گردش در برنامه** · تصاویر حاصل اجرای کامل برنامه با پایگاه دادهٔ محلی SQLite و دادهٔ نمونه‌اند.

## از نتیجه تا ترکیب هفتهٔ بعد

### 01 · مسابقهٔ پیش رو

![مسابقهٔ پیش رو](docs/images/home.png)

آرسنال بارسلونا را ۲ بر ۱ برده و باید برای بازی با بایرن مونیخ آماده شود. مربی حریف بعدی، زمان باقی‌مانده و آمادگی ۱۸ بازیکن را در یک صفحه می‌بیند.

### 02 · مرور هفتهٔ اول

![مرور هفتهٔ اول](docs/images/previous.png)

خلاصهٔ هفتهٔ اول برد خانگی را نشان می‌دهد. نتیجه را با دو تصویر بعدی مقایسه کنید تا اثر ثبت پایان بازی را ببینید. در این نمونه رویدادهای جزئی بازیکنان وارد نشده‌اند.

<details>
<summary>از سوت پایان تا ثبت مالی</summary>

[نمای مدیریت مسابقه](backend/matches/views.py) نتیجه را ذخیره می‌کند. [پردازش نتیجه](backend/matches/signals.py) وضعیت بازی و پرچم `standings_processed` را بررسی می‌کند تا ذخیرهٔ دوباره به پاداش تکراری منجر نشود. [تست یکپارچه](backend/integration_tests/test_full_match_cycle.py) اثر برد ۲ بر ۱ بر جدول و بودجه را دنبال می‌کند.

</details>

### 03 · بررسی جدول لیگ

![بررسی جدول لیگ](docs/images/table.png)

آرسنال با یک برد **۳ امتیاز** دارد. دو گل زده و یک گل خورده، تفاضل **مثبت یک** می‌دهد. همهٔ بازی‌های هفتهٔ اول نمونه با نتیجهٔ ۲ بر ۱ تمام شده‌اند، پس چند تیم در این شاخص‌ها برابرند.

<details>
<summary>تست برنامهٔ مسابقات چه چیزی را می‌سنجد؟</summary>

در لیگ ۱۶ تیمی هر باشگاه ۱۵ بار میزبان و ۱۵ بار مهمان است. شمارش ۲۴۰ بازی به‌تنهایی جایگزینی یک مسابقه با بازی تکراری را تشخیص نمی‌دهد. [آزمون تقویم](backend/matches/test_schedule.py) برای ۵ و ۸ تیم، جفت‌های مرتب را با جایگشت‌ها مقایسه می‌کند. تصویر حاصل اجرای جداگانه با ۱۶ باشگاه است.

</details>

### 04 · ردیابی پاداش

![ردیابی پاداش](docs/images/profile.png)

بودجهٔ اولیهٔ باشگاه ۱٬۰۰۰ واحد بود. دفتر مالی ۱۴٬۰۰۰ واحد پاداش برد خانگی و ۱۰ جم را جدا ثبت کرد. حالا پروفایل **۱۵٬۰۰۰** واحد نشان می‌دهد. این ارقام به تنظیمات همین باشگاه مربوط‌اند.

### 05 · آماده‌سازی برای بایرن

![آماده‌سازی برای بایرن](docs/images/team.png)

آرسنال در هفتهٔ دوم مهمان است. مربی پیش‌نویس همین بازی را با آرایش ۴-۳-۳ باز می‌کند. تا پیش از ارسال، ترکیب قابل تغییر است.

### 06 · بازبینی یازده بازیکن

![بازبینی یازده بازیکن](docs/images/pitch.png)

در زمین، هر بازیکن جایگاه تاکتیکی مشخصی دارد. این تصویر بخش پایین همان پیش‌نویس است. وضعیت تأیید داور را باید جداگانه بررسی کرد.

<details>
<summary>پیام وضعیت چطور به بیننده می‌رسد؟</summary>

[فرستنده](backend/realtime/events.py) پیام را به گروه مختص شناسهٔ بازی می‌فرستد. [مصرف‌کننده](backend/realtime/consumers.py) هنگام اتصال عضو همان گروه می‌شود و داده را به صورت JSON ارسال می‌کند. نمونهٔ زیر بعد از آغاز بازی هفتهٔ دوم دریافت شد. از یک پیام نمی‌توان زمان تأخیر معمول سامانه را نتیجه گرفت.

</details>

### 07 · بازار نقل‌وانتقالات

![بازار نقل‌وانتقالات](docs/images/market.png)

در صفحهٔ استعدادیابی می‌توان بازیکنان را به تفکیک باشگاه بررسی کرد و بعد دربارهٔ انتقال تصمیم گرفت. در سناریوی بالا ترکیب باشگاه‌ها بدون انتقال باقی مانده است.

## معماری و فناوری‌ها

```mermaid
flowchart LR
  T[Teams] --> F[Fixture engine]
  F --> M[(Matches)]
  M --> S[Result handler]
  S --> L[Standings]
  S --> B[Budget and rewards]
  M --> E[Channels via Redis]
  E --> W[WebSocket viewer]
  L --> A[Django REST]
  B --> A
  A --> R[React and Capacitor]
```

| لایه | مسئولیت | کد |
|---|---|---|
| **React · Vite** | ترکیب، تقویم و جدول | [`frontend/src/components/`](frontend/src/components/) |
| **Django REST** | دریافت تقویم و ثبت نتیجه | [`backend/matches/views.py`](backend/matches/views.py) |
| **Django ORM** | ذخیرهٔ بازی و رتبهٔ باشگاه | [`backend/matches/models.py`](backend/matches/models.py) |
| **Redis · Channels** | پخش رویداد بر اساس شناسهٔ مسابقه | [`backend/realtime/consumers.py`](backend/realtime/consumers.py) |
| **Capacitor** | بسته‌بندی وب برای اندروید | [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) |

<details>
<summary>مدل داده و روابط اصلی</summary>

```mermaid
erDiagram
  TEAM ||--o{ MATCH : hosts
  TEAM ||--o{ MATCH : visits
  TOURNAMENT ||--o{ MATCH : schedules
  TOURNAMENT ||--o{ LEAGUESTANDING : ranks
  TEAM ||--o{ TRANSACTION : receives
```

</details>

<details>
<summary>مسیرهای API و دادهٔ دریافت‌شده</summary>

```text
GET /api/teams/1/schedule/
GET /api/matches/standings/
WS  /ws/match/{match_id}/
```

نمونهٔ JSON پیام وب‌سوکت پس از شروع بازی است و از پاسخ دو درخواست HTTP جداست.

```json
{
  "type": "status_update",
  "half_status": "1ST_HALF",
  "status": "LIVE",
  "home_score": 0,
  "away_score": 0,
  "home_penalties": null,
  "away_penalties": null,
  "advance_result": null
}
```

</details>

<details>
<summary>ساختار مخزن</summary>

```text
backend/
  teams/        Clubs and players
  matches/      Fixtures and results
  realtime/     Socket routing and events
  economy/      Transactions
frontend/src/   Web client
docs/           Guides and gallery
```

</details>

<details>
<summary>پایتون · آزمون جفت‌ها</summary>


```python
count = generate_league_fixtures(league, teams, timezone.now())
self.assertEqual(count, size * (size - 1))
pairs = Match.objects.filter(tournament=league).values_list('home_team_id', 'away_team_id')
self.assertCountEqual(pairs, permutations([team.pk for team in teams], 2))
```

</details>

## چرا پنج تیم به ده هفته نیاز دارند؟

در نمونهٔ اصلی لیگ ۱۶ تیم دارد و هر باشگاه ۳۰ بار بازی می‌کند. برای دیدن اثر تعداد فرد تیم‌ها، لیگ کوچک‌تری را در نظر بگیرید. اگر در هفتهٔ اول الف با ب و ج با د بازی کنند، تیم هـ استراحت دارد. در دور برگشت جای میزبان و مهمان عوض می‌شود.

| تیم فعال | بازی در هفته | هفته‌های رفت و برگشت | کل بازی‌ها |
| ---: | ---: | ---: | ---: |
| ۵ | ۲ | ۱۰ | ۲۰ |
| ۸ | ۴ | ۱۴ | ۵۶ |
| ۱۶ | ۸ | ۳۰ | ۲۴۰ |

[موتور زمان‌بندی](backend/matches/fixture_engine.py) تیم‌های فعال را بُر می‌زند، برای تعداد فرد یک جای خالی می‌گذارد و با ثابت نگه داشتن یک جایگاه، بقیه را می‌چرخاند. در مثال پنج‌تیمی، هر باشگاه چهار بار میزبان، چهار بار مهمان و دو هفته در استراحت است.

در برنامهٔ روزانه با وقفهٔ [جام حذفی](backend/matches/cup_engine.py) بعد از هر شش هفته، اگر لیگ اول سپتامبر آغاز شود، روز هفتم برای جام خالی می‌ماند و هفتهٔ هفتم لیگ روز هشتم برگزار می‌شود.

## مسیر یک فصل

| کار | محل پیاده‌سازی |
| --- | --- |
| ساخت باشگاه و جذب بازیکن | [تیم‌ها](backend/teams/) و [نقل‌وانتقال](backend/transfers/) |
| برنامه و نتیجه | [مدل مسابقه](backend/matches/models.py) و [تقویم](frontend/src/components/team/TeamScheduleView.jsx) |
| پیگیری زنده | [کنترل بازی](backend/matches/views.py) و [وب‌سوکت](backend/realtime/consumers.py) |
| رتبه و بودجه | [جدول لیگ](frontend/src/components/team/LeagueStandingsTable.jsx) و [اقتصاد باشگاه](backend/economy/services.py) |

اگر مربی پیش از انتخاب کارت از پک خارج شود، [سرویس پک](backend/gacha/services.py) با بازگشت به همان پک، سه کارت قبلی را بدون هزینهٔ دوباره نشان می‌دهد. تا انتخاب کامل نشود پک دیگری باز نمی‌شود. گذشت پنج دقیقه باعث بازپرداخت یا قرعه‌کشی دوباره نمی‌شود.

<a id="setup"></a>

## راه‌اندازی

از یک نسخهٔ تازه، محیط مجزای پایتون و Node.js 22 استفاده کنید. فرمان‌ها برای پوستهٔ POSIX هستند. در پاورشل محیط را با `.venv\Scripts\Activate.ps1` فعال کنید.

</div>

```sh
cd backend
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

<div dir="rtl">

در [تنظیمات محلی](backend/.env.example) مقدار تولیدشده را در `DJANGO_SECRET_KEY` قرار دهید، فایل را خصوصی نگه دارید و برای توسعه `DEBUG=True` بگذارید. نشانی‌های محلی پورت ۳۰۰۰ را در `CORS_ALLOWED_ORIGINS` وارد کنید. پیش از مهاجرت، [انتخاب پایگاه داده](backend/config/settings.py) را بررسی کنید. با `DATABASE_URL` یک PostgreSQL مجزا تعیین کنید. اگر نشانی خالی باشد برنامه دسترسی به PostgreSQL را می‌سنجد و ممکن است از SQLite استفاده کند. برای ارتباط زنده Redis محلی را اجرا کنید. اگر نشانی با `redis://127.0.0.1:6379/0` فرق دارد، `REDIS_URL` را تنظیم کنید.

</div>

```sh
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

<div dir="rtl">

در ترمینال دوم از [پوشهٔ وب](frontend/README.md) فرمان‌های `npm ci` و `npm run dev` را اجرا کنید. در [صفحهٔ محلی](http://localhost:3000) با حساب مدیر باشگاه بسازید. برای مربی تازه رمز تعیین کنید یا برای اتصال مربی آزاد موجود، کادر رمز را خالی بگذارید. سطح دسترسی در حالت توسعه هم بررسی می‌شود.

ورود با رمز برای مربی‌های ساخته‌شده با ابزار آماده‌سازی فهرست غیرفعال است. با `python manage.py changepassword USERNAME` رمز شخصی بسازید. رمزهای فعلی حفظ می‌شوند. حساب‌هایی که به رمز پیش‌فرض یا ذخیرهٔ متن ساده متکی بودند به بازنشانی نیاز دارند.

<a id="tests"></a>

## آزمون‌ها

از پوشهٔ `backend` با [وابستگی‌های نصب‌شده](backend/requirements.txt) اجرا کنید. آزمون‌های جنگو از SQLite استفاده می‌کنند.

</div>

```sh
python manage.py test teams.test_registration matches.test_schedule economy.test_soft_cap
python manage.py test matches.tests.CupEngineTestCase
python manage.py test integration_tests.test_full_match_cycle
```

<div dir="rtl">

[آزمون جام](backend/matches/tests.py) صعود پس از ضربات پنالتی و [آزمون یکپارچه](backend/integration_tests/test_full_match_cycle.py) اثر نتیجه بر جدول و بودجه را بررسی می‌کنند. [آزمون بار](backend/load_tests/) جداست. در پوشهٔ وب با `npm run build` خروجی را بسازید و [روند ساخت اندروید](.github/workflows/build-apk.yml) را ببینید.

## مطالعهٔ بیشتر

- [ساختار مخزن](docs/structure.md) · [راهنمای تست](docs/testing.md) · [ورود](docs/images/login.png)
- [اقتصاد](docs/economy.md) · [امکانات باشگاه](docs/facilities.md) · [انتقالات](docs/transfers.md)
- [طرح دوحذفی](docs/double-elimination.md) · [پست بازیکنان افسانه‌ای](docs/legend-positions.md)

</div>
