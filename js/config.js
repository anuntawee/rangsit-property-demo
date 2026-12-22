// =====================================================================
// RangsitStay — Central Configuration
// แก้ไขค่า Supabase และ LINE OA ที่ไฟล์นี้เพียงจุดเดียว
// =====================================================================

export const CONFIG = {
  BRAND_NAME: 'RangsitStay',
  BRAND_SHORT: 'RS',
  BRAND_SUBTITLE: 'ห้องพร้อมอยู่ & บ้านเช่า มธ. / ม.กรุงเทพ / ทั่ว กทม.-ปริมณฑล',

  // 1) นำค่าจาก Supabase Dashboard → Settings → API มาวางที่นี่
  //    (ใช้เฉพาะ anon / publishable key เท่านั้น ห้ามใช้ service_role key!)
  //    หากปล่อยว่างไว้ ระบบจะทำงานใน Demo Mode ด้วยข้อมูลจำลองอัตโนมัติ
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  // 2) ชื่อ Storage Bucket (ต้องตรงกับ supabase/schema.sql)
  STORAGE_BUCKET: 'property-images',

  // 3) LINE OA สำหรับปุ่ม "ทัก LINE" (เช่น '@rangsitstay')
  //    หากปล่อยเป็น '@yourlineid' จะแสดงข้อความแจ้งเตือนให้คัดลอกข้อความแทนการเปิดลิงก์
  LINE_OA_ID: '@yourlineid',

  // 4) อัตราส่วนแบ่งตัวอย่างสำหรับคำนวณในหน้าหลังบ้าน (0.20 = 20%)
  COMMISSION_SHARE_RATE: 0.20,
};

export const isSupabaseConfigured = () =>
  Boolean(
    CONFIG.SUPABASE_URL &&
    CONFIG.SUPABASE_ANON_KEY &&
    CONFIG.SUPABASE_URL.startsWith('http')
  );
