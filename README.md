# RangsitStay — เว็บห้องเช่า & บ้านเช่า (Static Front-end + Supabase Free Tier)

ระบบประกาศห้องเช่าและบ้านเช่าพร้อมเข้าอยู่ โซน **ม.ธรรมศาสตร์ รังสิต (TU)**, **ม.กรุงเทพ (BU)** และ **บ้านเช่าทั่วกรุงเทพฯ-ปริมณฑล**

- **Front-end (Static, Zero-build):** Deploy ฟรีได้ทั้ง **GitHub Pages**, **Cloudflare Pages**, และ **Netlify Free**
- **Back-end / Database / Auth / Storage:** **Supabase (Free Tier)**
  - PostgreSQL เก็บข้อมูลทรัพย์ สถานะ และ Lead / Ref Code Log
  - Google Sign-In (Gmail) + Row Level Security (`admin_users` allowlist)
  - Storage (`property-images`) รองรับอัปโหลดรูปจริงจากมือถือพร้อมย่อขนาดเป็น WebP อัตโนมัติ

## โครงสร้างโปรเจกต์
```text
├── index.html             # หน้าลูกค้า (ค้นหา / กรองโซน / ดูรายละเอียด / ทัก LINE + Ref Code)
├── admin/
│   └── index.html         # หลังบ้านนายหน้า (Login ด้วย Gmail / เพิ่ม-แก้ห้อง / อัปโหลดรูป / Lead Log)
├── css/
│   └── styles.css         # Theme & shared styles
├── js/
│   ├── config.js          # ตั้งค่า SUPABASE_URL, SUPABASE_ANON_KEY, LINE_OA_ID
│   ├── sample-data.js     # ข้อมูลตัวอย่างสำหรับ Demo Fallback Mode
│   ├── supabase.js        # Supabase client, บีบอัดรูปฝั่งมือถือ & LINE link builder
│   ├── app.js             # Logic หน้าลูกค้า
│   └── admin.js           # Logic หลังบ้านนายหน้า
├── supabase/
│   ├── schema.sql         # สร้างตาราง, RLS, RPC และ Storage bucket
│   └── seed.sql           # ข้อมูลตัวอย่าง 11 รายการ
└── SUPABASE_SETUP.md      # คู่มือเชื่อมต่อ Supabase + Google OAuth ทีละขั้นตอน
```

## การเริ่มต้นใช้งานจริง
ดูขั้นตอนทั้งหมดใน [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md)

> หากยังไม่ได้ใส่ค่า `SUPABASE_URL` และ `SUPABASE_ANON_KEY` ใน `js/config.js` หน้าเว็บจะทำงานใน **Demo Fallback Mode** อัตโนมัติเพื่อให้เปิดโชว์ลูกค้าได้ทันที
