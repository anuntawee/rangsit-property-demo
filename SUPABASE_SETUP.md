# คู่มือตั้งค่า Supabase (Free Tier) + Google Sign-In (Gmail)

ทำตาม 5 ขั้นตอนนี้เพื่อให้เว็บ RangsitStay ทำงานแบบ **เก็บข้อมูลจริง + ล็อกอิน Gmail จริง + อัปโหลดรูปจริง** ฟรี 0 บาท/เดือนครับ

---

## ขั้นตอนที่ 1: สร้างโปรเจกต์ Supabase
1. เข้า [supabase.com](https://supabase.com) แล้วสมัคร/ล็อกอิน
2. กด **New Project** เลือก Region เป็น **Southeast Asia (Singapore)** (ใกล้ไทยที่สุด โหลดไวสุด)
3. ตั้งรหัสผ่านฐานข้อมูลเก็บไว้ แล้วรอโปรเจกต์สร้างเสร็จ (~1 นาที)

---

## ขั้นตอนที่ 2: สร้างตารางฐานข้อมูล + RLS + Storage Bucket
1. ไปที่เมนู **SQL Editor → New query**
2. คัดลอกโค้ดทั้งหมดจากไฟล์ [`supabase/schema.sql`](./supabase/schema.sql) ไปวางแล้วกด **Run**
3. *(ถ้าต้องการข้อมูลห้องตัวอย่าง 11 รายการ)* เปิด New query อีกครั้ง คัดลอกโค้ดจาก [`supabase/seed.sql`](./supabase/seed.sql) ไปวางแล้วกด **Run**

---

## ขั้นตอนที่ 3: เพิ่ม Gmail นายหน้าเข้า Allowlist (`admin_users`)
ใน **SQL Editor** รันคำสั่งนี้ (เปลี่ยนเป็นอีเมล Gmail จริงของคุณและนายหน้า):

```sql
insert into public.admin_users (email, display_name, role) values
  ('your-email@gmail.com', 'Owner / Dev', 'OWNER'),
  ('agent-email@gmail.com', 'Property Agent', 'AGENT')
on conflict (email) do nothing;
```

> เฉพาะอีเมลที่อยู่ในตาราง `admin_users` เท่านั้นที่เข้าจัดการ `/admin/` เพิ่ม/แก้ไขห้อง อัปโหลดรูป และดู Lead Log ได้

---

## ขั้นตอนที่ 4: เปิดใช้ Google Sign-In (Gmail Login)
1. ไปที่ [Google Cloud Console](https://console.cloud.google.com/) → สร้างโปรเจกต์ (หรือเลือกโปรเจกต์ที่มีอยู่)
2. ไปที่ **APIs & Services → OAuth consent screen** → เลือก **External** กรอกชื่อแอปและอีเมลให้ครบ
3. ไปที่ **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   - Application type: **Web application**
   - **Authorized redirect URIs:** ใส่ Callback URL จาก Supabase (ดูได้ใน Supabase → Authentication → Providers → Google) เช่น:
     ```text
     https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback
     ```
4. คัดลอก **Client ID** และ **Client Secret** ไปวางใน **Supabase → Authentication → Providers → Google** แล้วกด **Enable & Save**
5. ไปที่ **Supabase → Authentication → URL Configuration**:
   - **Site URL:** `https://anuntawee.github.io/rangsit-property-demo/` *(หรือโดเมนจริงของคุณ)*
   - **Redirect URLs:** เพิ่ม URL ของหน้า `/admin/` ทั้งหมดที่ใช้ เช่น:
     ```text
     https://anuntawee.github.io/rangsit-property-demo/admin/
     http://localhost:8080/admin/
     ```

---

## ขั้นตอนที่ 5: เชื่อมค่าใน `js/config.js` และ Push ขึ้น GitHub
1. ใน Supabase ไปที่ **Settings → API** (หรือ Project Settings → Data API / API Keys)
2. คัดลอก **Project URL** และ **`anon` (publishable) key** *(ห้ามใช้ `service_role` key เด็ดขาด)*
3. เปิดไฟล์ [`js/config.js`](./js/config.js) แล้วใส่ค่า:
   ```js
   SUPABASE_URL: 'https://<YOUR-PROJECT-REF>.supabase.co',
   SUPABASE_ANON_KEY: 'eyJ...',
   LINE_OA_ID: '@yourrealid',
   ```
4. Commit & Push ขึ้น branch `main` ของ GitHub → รอ 30–60 วินาที เว็บจะเปลี่ยนจากโหมด Demo เป็นระบบจริงทันที!

---

## เช็กลิสต์ทดสอบหลังตั้งค่าเสร็จ
- [ ] เข้า `/admin/` ด้วย **Gmail ที่ไม่อยู่ใน `admin_users`** → ต้องขึ้นหน้า **"ไม่มีสิทธิ์เข้าถึง"**
- [ ] เข้า `/admin/` ด้วย **Gmail ที่เพิ่มไว้** → เข้า Dashboard ได้
- [ ] ลองเพิ่มห้องใหม่ + **อัปโหลดรูปจริงจากมือถือ** → รีเฟรชหน้า `/` ต้องยังเห็นห้องและรูปอยู่
- [ ] ลองกดปุ่ม `ทัก LINE` ที่หน้า `/` → เช็กใน `/admin/` ต้องเห็น Ref Code Log `#W...` บันทึกจริง
- [ ] ลองเปลี่ยนสถานะ Lead เป็น **`ปิดเคสแล้ว`** → ยอด **ส่วนแบ่งปิดเคส (20%)** ต้องอัปเดตทันที
