-- کدهای SQL برای ایجاد جدول‌های مورد نیاز در دیتابیس Supabase (پستگرس)

-- ==========================================
-- ⚠️ رفع خطای کش شدن اسکیمای Supabase یا عدم وجود ستون (Schema Cache Error):
-- اگر حین کار با خطا مواجه شدید (مانند: could not find the pin column of profiles in the schema cache)
-- کافیست کدهای زیر را در بخش SQL Editor در Supabase کپی و اجرا (Run) کنید تا کش دیتابیس بروزرسانی شود:
--
-- notify pgrst, 'reload schema';
--
-- اگر قبلاً جدول profiles را داشتید و ستون pin به آن اضافه نشده است، کد زیر را هم اجرا کنید:
-- alter table public.profiles add column if not exists pin text default '1234' not null;
--
-- ⚠️ رفع خطای کلید خارجی به جدول Auth (profiles_id_fkey constraint violation):
-- از آنجا که ورود و ثبت‌نام با سیستم ساده و ایمن شماره همراه و پین‌کد کار می‌کند و نیازی به بخش Auth پیچیده Supabase ندارد،
-- اگر خطای profiles_id_fkey دریافت کردید، دستور SQL زیر را در بخش SQL Editor اجرا کنید تا قید کلید خارجی متصل به جدول Auth حذف شود:
--
-- alter table public.profiles drop constraint if exists profiles_id_fkey;
-- ==========================================

-- فعال‌سازی افزونه UUID در صورت عدم فعال‌بودن
create extension if not exists "uuid-ossp";

-- ۱. جدول دسته‌بندی‌ها (categories)
create table if not exists public.categories (
    id text primary key,
    name text not null unique,
    icon text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ۲. جدول محصولات یا آیتم‌های منو (menu_items)
create table if not exists public.menu_items (
    id bigint primary key, -- شناسه عددی منطبق با سیستم کلاینت
    name text not null,
    "desc" text, -- استفاده از کوتیشن برای کلمه کلیدی رزرو شده desc
    price bigint not null,
    priceStr text,
    image text,
    tag text,
    bg text default 'bg-[#F9FBF9]',
    category text references public.categories(name) on update cascade on delete set null,
    discount integer,
    isAvailable boolean default true not null,
    toppings jsonb default '[]'::jsonb, -- لیستی از تاپینگ‌های اختیاری به همراه قیمت
    variants jsonb default '[]'::jsonb, -- لیستی از نوع‌ها یا مشخصات اختیاری با قیمت اختیاری
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ۳. جدول پروفایل و مشخصات فردی کاربران (profiles - مستقل از auth.users برای راحتی راه‌اندازی)
create table if not exists public.profiles (
    id uuid default gen_random_uuid() primary key,
    phone text not null unique,
    name text default 'همراه رَواق',
    pin text default '1234' not null, -- پین‌کد یا رمز عبور ۴ رقمی کاربر
    avatar_url text,
    is_admin boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ۴. جدول سفارشات (orders)
create table if not exists public.orders (
    id text primary key, -- شناسه سفارش (مثلا ۸ کاراکتری مانند 4A7B9C)
    user_id uuid references public.profiles(id) on delete set null,
    total bigint not null,
    status integer default 0 not null, -- 0: در انتظار، 1: تایید شده، 2: تحویل داده شده
    date timestamp with time zone default timezone('utc'::text, now()) not null,
    items jsonb not null, -- کدهای کالا، قیمت و تعداد خریداری شده به صورت JSON
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ۵. جدول خط زمانی سفارشات (order_timeline) برای رهگیری وضعیت‌های مختلف سفارش
create table if not exists public.order_timeline (
    id uuid default gen_random_uuid() primary key,
    order_id text references public.orders(id) on delete cascade not null,
    status integer not null, -- وضعیت سفارش
    title text not null, -- عنوان رویداد (مثلا: "سفارش ثبت شد")
    description text, -- توضیحات تکمیلی
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ۶. جدول علاقه‌مندی‌های کاربر (favorites)
create table if not exists public.favorites (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    menu_item_id bigint references public.menu_items(id) on delete cascade not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique (user_id, menu_item_id) -- جلوگیری از تکراری شدن علاقه‌مندی‌ها
);

-- ۷. جدول لاگ‌های امنیتی (درخواست تغییر رمز تفکیک شده کاربر)
create table if not exists public.security_logs (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references public.profiles(id) on delete cascade not null,
    action_type text not null, -- تغییر پین رمز عبور "password_change"
    ip_address text,
    user_agent text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- سیاست‌های امنیت داده (Row Level Security - RLS)
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_timeline enable row level security;
alter table public.favorites enable row level security;
alter table public.security_logs enable row level security;

-- تعریف سیاست‌های دسترسی همه‌جانبه (Public Full-Access Policies) برای پروژه‌های آزمایشی و سهولت استفاده
create policy "Allow public access for categories" on public.categories for all using (true) with check (true);
create policy "Allow public access for menu_items" on public.menu_items for all using (true) with check (true);
create policy "Allow public access for profiles" on public.profiles for all using (true) with check (true);
create policy "Allow public access for orders" on public.orders for all using (true) with check (true);
create policy "Allow public access for order_timeline" on public.order_timeline for all using (true) with check (true);
create policy "Allow public access for favorites" on public.favorites for all using (true) with check (true);
create policy "Allow public access for security_logs" on public.security_logs for all using (true) with check (true);

-- ۸. جدول تنظیمات عمومی سیستم (ravaq_settings) برای ذخیره ترتیب دسته‌بندی‌ها و محصولات و کليد API هوشمند
create table if not exists public.ravaq_settings (
    key text primary key,
    value text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- فعال‌سازی امنیت داده (RLS) برای جدول تنظیمات
alter table public.ravaq_settings enable row level security;

-- تعریف سیاست دسترسی برای جدول تنظیمات
create policy "Allow public access for ravaq_settings" on public.ravaq_settings for all using (true) with check (true);

-- مقداردهی اولیه کلید API نمونه (LLM7) در دیتابیس
insert into public.ravaq_settings (key, value)
values ('gemini_api_key', '5bpnGrB9o/SdD8WvJKTz8daWDXPgd4FaViuDuyTWIq+ADEB2Tntay69e9jn4GiM1aHGoaa9vual6QxAD+rDqJL4+FNaWCFnEkfO4HVcbJlTR26PiC/62nE/PE5XUSvWdkAoVAqpc6DIS07k=')
on conflict (key) do nothing;

-- ۹. جدول اعلان‌های سراسری کافه رَواق
create table if not exists public.ravaq_notifications (
    id uuid default gen_random_uuid() primary key,
    title text not null,
    message text not null,
    image_url text,
    target_users text default 'all' not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- فعال‌سازی امنیت داده (RLS) برای جدول اعلان‌ها
alter table public.ravaq_notifications enable row level security;

-- تعریف سیاست دسترسی همگانی (Public Read/Write) برای اعلان‌ها
create policy "Allow all access for ravaq_notifications" on public.ravaq_notifications for all using (true) with check (true);


-- =========================================================================
-- دستورات بروزرسانی جدول‌ها برای دیتابیس‌های از قبل ایجاد شده (ادمین):
-- اگر قبلاً دیتابیس را ساخته‌اید، فقط کدهای زیر را در SQL Editor اجرا کنید:
--
-- alter table public.menu_items add column if not exists toppings jsonb default '[]'::jsonb;
-- alter table public.menu_items add column if not exists variants jsonb default '[]'::jsonb;
-- =========================================================================


