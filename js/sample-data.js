// =====================================================================
// Shared Labels, Sample Fallback Data & SVG Placeholder Generator
// =====================================================================

export const ZONE_LABELS = {
  ALL: 'ทั้งหมด',
  TU: 'ม.ธรรมศาสตร์ (TU)',
  BU: 'ม.กรุงเทพ (BU)',
  BKK: 'บ้านกรุงเทพฯ',
  METRO: 'บ้านปริมณฑล',
};

export const TYPE_LABELS = {
  CONDO: 'คอนโด',
  DORM: 'หอพัก',
  HOUSE: 'บ้านเดี่ยว/แฝด',
  TOWNHOME: 'ทาวน์โฮม',
};

export const STATUS_META = {
  AVAILABLE: { label: 'พร้อมเข้าอยู่', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  RESERVED: { label: 'ติดจอง', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  RENTED: { label: 'ปล่อยเช่าแล้ว', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
  HIDDEN: { label: 'ซ่อนจากหน้าเว็บ', cls: 'bg-slate-100 text-slate-600 border border-slate-200' },
};

export const LEAD_STATUS_META = {
  NEW: { label: 'ลูกค้าใหม่', cls: 'bg-blue-50 text-blue-700 border border-blue-200' },
  CONTACTED: { label: 'กำลังคุย', cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200' },
  SCHEDULED: { label: 'นัดดูห้องแล้ว', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
  CLOSED: { label: 'ปิดเคสแล้ว', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  CANCELLED: { label: 'ยกเลิก', cls: 'bg-slate-100 text-slate-600 border border-slate-200' },
};

export const REQUEST_TYPE_LABELS = {
  LINE_CLICK: 'กดทัก LINE',
  FIND_ROOM: 'ให้ช่วยหาห้อง',
  LIST_PROPERTY: 'ฝากปล่อยเช่า',
};

const PALETTES = {
  TU: ['#2563eb', '#38bdf8'],
  BU: ['#7c3aed', '#a78bfa'],
  BKK: ['#4f46e5', '#818cf8'],
  METRO: ['#059669', '#34d399'],
};

export function formatMoney(n) {
  return Number(n || 0).toLocaleString('th-TH');
}

export function genRefCode() {
  const rand = Math.floor(1000 + Math.random() * 8999);
  const ts = String(Date.now()).slice(-2);
  return `#W${rand}${ts}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatThaiDateTime(isoString) {
  if (!isoString) return '-';
  try {
    const d = new Date(isoString);
    return d.toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

export function buildRoomSVG(p, scene = 'ห้องนั่งเล่น') {
  const [c1, c2] = PALETTES[p.zone] || ['#2563eb', '#38bdf8'];
  const iconMap = {
    CONDO: 'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M3 21h18',
    DORM: 'M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h6',
    HOUSE: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6',
    TOWNHOME: 'M3 21h18M5 21V8l7-4 7 4v13M9 21v-4h6v4M9 11h2m2 0h2',
  };
  const pathD = iconMap[p.type] || iconMap.CONDO;
  const gradId = `g-${escapeHtml(p.id)}-${escapeHtml(p.code)}-${scene.length}`;

  return `
    <svg viewBox="0 0 400 220" class="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}" stop-opacity="0.9" />
          <stop offset="100%" stop-color="${c2}" stop-opacity="0.7" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#${gradId})" />
      <circle cx="340" cy="40" r="70" fill="white" fill-opacity="0.14" />
      <circle cx="50" cy="200" r="90" fill="white" fill-opacity="0.12" />
      <g transform="translate(160, 48) scale(3.3)" stroke="white" stroke-opacity="0.95" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${pathD}" />
      </g>
      <text x="200" y="168" text-anchor="middle" fill="white" font-size="13" font-weight="600" opacity="0.96">
        ${escapeHtml(scene)} • ${escapeHtml(TYPE_LABELS[p.type] || '')}
      </text>
      <text x="200" y="188" text-anchor="middle" fill="white" font-size="11" opacity="0.85">
        ภาพตัวอย่าง Mockup (${escapeHtml(p.code)})
      </text>
    </svg>
  `;
}

export const SAMPLE_PROPERTIES = [
  {
    id: 1,
    code: 'TU-104',
    title: 'Plum Condo Park Rangsit ห้องมุมพร้อมเข้า',
    zone: 'TU',
    type: 'CONDO',
    status: 'AVAILABLE',
    price: 8500,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามนิติบุคคล',
    electric_rate: 'ตามมิเตอร์การไฟฟ้า',
    bedrooms: 1,
    bathrooms: 1,
    area: 26,
    floor: 6,
    distance: 'ห่าง ม.ธรรมศาสตร์ 800 ม.',
    pet_friendly: false,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['แอร์', 'เครื่องซักผ้า', 'ตู้เย็น', 'ไมโครเวฟ', 'ที่จอดรถ', 'ฟิตเนส & สระว่ายน้ำ'],
    description: 'ห้องมุมแสงดี เฟอร์นิเจอร์บิวท์อินครบ เดินทางสะดวกใกล้ประตูเชียงรากและตลาด มีรถตู้ผ่านหน้าโครงการ เหมาะสำหรับนักศึกษาและคนทำงาน',
    images: [],
    views: 142,
    line_clicks: 9,
  },
  {
    id: 2,
    code: 'BU-208',
    title: 'Kave TU / ใกล้ ม.กรุงเทพ ซอยรังสิตภิรมย์',
    zone: 'BU',
    type: 'CONDO',
    status: 'AVAILABLE',
    price: 11500,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามนิติบุคคล',
    electric_rate: 'ตามมิเตอร์การไฟฟ้า',
    bedrooms: 1,
    bathrooms: 1,
    area: 28,
    floor: 4,
    distance: 'ห่าง ม.กรุงเทพ 450 ม.',
    pet_friendly: false,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['แอร์', 'Smart TV', 'Wi-Fi ฟรี', 'Co-working Space', 'เครื่องทำน้ำอุ่น', 'คีย์การ์ด'],
    description: 'แต่งสไตล์มินิมอล พร้อมอยู่แค่หิ้วกระเป๋าเข้าได้เลย เดินไป ม.กรุงเทพ ได้ ส่วนกลางจัดเต็ม ฟิตเนส 24 ชม.',
    images: [],
    views: 198,
    line_clicks: 14,
  },
  {
    id: 3,
    code: 'HS-012',
    title: 'บ้านเดี่ยว 2 ชั้น คลองหลวง ปทุมธานี รีโนเวทใหม่ทั้งหลัง',
    zone: 'METRO',
    type: 'HOUSE',
    status: 'AVAILABLE',
    price: 18000,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 3,
    bathrooms: 2,
    area: 120,
    floor: 2,
    distance: 'ปทุมธานี • ขับรถถึง มธ. 7 นาที',
    pet_friendly: true,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['จอดรถ 2 คัน', 'เลี้ยงสัตว์ได้', 'แอร์ 3 เครื่อง', 'ครัวต่อเติม', 'สวนหน้าบ้าน', 'รปภ. 24 ชม.'],
    description: 'เหมาะอยู่เป็นครอบครัวหรือแชร์กับเพื่อน 3-4 คน เลี้ยงน้องหมา/แมวได้ มีพื้นที่ซักล้างด้านหลัง หมู่บ้านเงียบสงบ',
    images: [],
    views: 87,
    line_clicks: 6,
  },
  {
    id: 4,
    code: 'TU-115',
    title: 'หอพักสร้างใหม่ ประตูเชียงราก ห้องกว้างมาก',
    zone: 'TU',
    type: 'DORM',
    status: 'RESERVED',
    price: 6200,
    deposit_months: 1,
    advance_months: 1,
    water_rate: '18 บ./หน่วย',
    electric_rate: '7 บ./หน่วย',
    bedrooms: 1,
    bathrooms: 1,
    area: 30,
    floor: 3,
    distance: 'ห่าง ม.ธรรมศาสตร์ 300 ม.',
    pet_friendly: false,
    available_from: 'ติดจอง (เช็กห้องใกล้เคียงได้)',
    amenities: ['แอร์', 'Wi-Fi ฟรี', 'เครื่องซักผ้าหยอดเหรียญ', 'สแกนนิ้วเข้า-ออก', 'ที่จอดมอเตอร์ไซค์'],
    description: 'หอพักยอดนิยมโซนเชียงราก ใกล้ร้านอาหารและ 7-Eleven เดินเข้ามอได้เลย ห้องน้ำแยกโซนเปียกแห้ง',
    images: [],
    views: 215,
    line_clicks: 18,
  },
  {
    id: 5,
    code: 'BU-221',
    title: 'ทาวน์โฮม 2 ชั้น ใกล้ม.กรุงเทพ แชร์เพื่อนคุ้มสุด',
    zone: 'METRO',
    type: 'TOWNHOME',
    status: 'AVAILABLE',
    price: 13500,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 2,
    bathrooms: 2,
    area: 85,
    floor: 2,
    distance: 'ปทุมธานี • ห่าง ม.กรุงเทพ 1.2 กม.',
    pet_friendly: true,
    available_from: 'ว่างพร้อมเข้า 1 ม.ค.',
    amenities: ['เลี้ยงสัตว์ได้', 'จอดรถ 1 คัน', 'แอร์ 2 เครื่อง', 'เครื่องซักผ้า', 'อินเทอร์เน็ตไฟเบอร์'],
    description: 'ทาวน์โฮมสไตล์โมเดิร์น ตกแต่งครบ พร้อมเข้าอยู่ หารกับเพื่อนตกคนละ 6,750 บาท เลี้ยงสัตว์ขนาดเล็กได้',
    images: [],
    views: 112,
    line_clicks: 7,
  },
  {
    id: 6,
    code: 'BU-199',
    title: 'Dcondo Campus Resort ห้องวิวสระ ชั้นสูง',
    zone: 'BU',
    type: 'CONDO',
    status: 'RENTED',
    price: 9000,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามนิติบุคคล',
    electric_rate: 'ตามมิเตอร์การไฟฟ้า',
    bedrooms: 1,
    bathrooms: 1,
    area: 30,
    floor: 7,
    distance: 'ห่าง ม.กรุงเทพ 600 ม.',
    pet_friendly: false,
    available_from: 'ปล่อยเช่าแล้ว (ปิดเคสผ่านเว็บ)',
    amenities: ['แอร์', 'วิวสระ', 'เครื่องทำน้ำอุ่น', 'ตู้เย็น', 'ฟิตเนส', 'รถรับส่ง'],
    description: 'ห้องตัวอย่างที่เพิ่งปิดสัญญาเช่า 1 ปีผ่านเว็บไซต์ ลูกค้าทัก LINE ด้วย Ref Code จากหน้ารายการนี้',
    images: [],
    views: 164,
    line_clicks: 11,
  },
  {
    id: 7,
    code: 'BKK-301',
    title: 'บ้านเดี่ยว 2 ชั้น ลาดพร้าว-โชคชัย 4 รีโนเวทพร้อมอยู่',
    zone: 'BKK',
    type: 'HOUSE',
    status: 'AVAILABLE',
    price: 35000,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามการประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 3,
    bathrooms: 3,
    area: 165,
    floor: 2,
    distance: 'กรุงเทพฯ • ใกล้ MRT โชคชัย 4',
    pet_friendly: true,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['เลี้ยงสัตว์ได้', 'จอดรถ 2 คัน', 'แอร์ 4 เครื่อง', 'ครัวไทยต่อเติม', 'ทำโฮมออฟฟิศได้'],
    description: 'บ้านเดี่ยวทำเลใจกลางเมือง เข้าออกได้ทั้งลาดพร้าว เลียบด่วน และรัชดา เหมาะอยู่อาศัยเป็นครอบครัวหรือทำโฮมออฟฟิศ',
    images: [],
    views: 173,
    line_clicks: 12,
  },
  {
    id: 8,
    code: 'BKK-308',
    title: 'ทาวน์โฮม 3 ชั้น พระราม 9 – กรุงเทพกรีฑา ใกล้ทางด่วน',
    zone: 'BKK',
    type: 'TOWNHOME',
    status: 'AVAILABLE',
    price: 28000,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามการประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 3,
    bathrooms: 3,
    area: 145,
    floor: 3,
    distance: 'กรุงเทพฯ • ใกล้ทางด่วนศรีรัช & ARL',
    pet_friendly: false,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['จอดรถ 2 คัน', 'แอร์ทั้งหลัง', 'คลับเฮาส์', 'สระว่ายน้ำ', 'รปภ. 24 ชม.'],
    description: 'ทาวน์โฮมหน้ากว้าง แต่งสวยพร้อมเฟอร์นิเจอร์ เดินทางเข้าพระราม 9 และสุวรรณภูมิสะดวกมาก ใกล้โรงเรียนนานาชาติ',
    images: [],
    views: 129,
    line_clicks: 8,
  },
  {
    id: 9,
    code: 'BKK-315',
    title: 'บ้านเดี่ยวหลังมุม บางนา-อุดมสุข ใกล้ BTS อุดมสุข',
    zone: 'BKK',
    type: 'HOUSE',
    status: 'AVAILABLE',
    price: 42000,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามการประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 4,
    bathrooms: 3,
    area: 210,
    floor: 2,
    distance: 'กรุงเทพฯ • ห่าง BTS อุดมสุข 1.8 กม.',
    pet_friendly: true,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['เลี้ยงสัตว์ได้', 'จอดรถ 3 คัน', 'สวนกว้างรอบบ้าน', 'แอร์ 5 เครื่อง', 'ห้องแม่บ้าน'],
    description: 'บ้านเดี่ยวขนาดใหญ่โซนบางนา-อุดมสุข พื้นที่สีเขียวเยอะ เป็นส่วนตัว เหมาะสำหรับครอบครัวใหญ่หรือชาวต่างชาติ',
    images: [],
    views: 94,
    line_clicks: 5,
  },
  {
    id: 10,
    code: 'MT-402',
    title: 'บ้านเดี่ยว บางใหญ่-ราชพฤกษ์ (นนทบุรี) ใกล้ MRT สายสีม่วง',
    zone: 'METRO',
    type: 'HOUSE',
    status: 'AVAILABLE',
    price: 22000,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามการประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 3,
    bathrooms: 2,
    area: 140,
    floor: 2,
    distance: 'นนทบุรี • ใกล้เซ็นทรัลเวสต์เกต',
    pet_friendly: true,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['เลี้ยงสัตว์ได้', 'จอดรถ 2 คัน', 'แอร์ 3 เครื่อง', 'ครัวบิวท์อิน', 'ฟิตเนส & สวนส่วนกลาง'],
    description: 'โครงการคุณภาพโซนนนทบุรี เดินทางเข้าเมืองทางราชพฤกษ์หรือ MRT คลองบางไผ่สะดวก เงียบสงบ ปลอดภัย',
    images: [],
    views: 156,
    line_clicks: 10,
  },
  {
    id: 11,
    code: 'MT-409',
    title: 'บ้านแฝด บางพลี-เทพารักษ์ (สมุทรปราการ) ใกล้เมกาบางนา',
    zone: 'METRO',
    type: 'HOUSE',
    status: 'AVAILABLE',
    price: 19500,
    deposit_months: 2,
    advance_months: 1,
    water_rate: 'ตามการประปา',
    electric_rate: 'ตามการไฟฟ้า',
    bedrooms: 3,
    bathrooms: 2,
    area: 125,
    floor: 2,
    distance: 'สมุทรปราการ • ขับรถ 10 นาทีถึงเมกาบางนา',
    pet_friendly: false,
    available_from: 'ว่างพร้อมเข้าอยู่ทันที',
    amenities: ['จอดรถ 2 คัน', 'แอร์ 3 เครื่อง', 'ต่อเติมหลังคาโรงรถ', 'ใกล้ทางด่วนบูรพาวิถี', 'รปภ. 24 ชม.'],
    description: 'บ้านแฝดสไตล์บ้านเดี่ยว พื้นที่ใช้สอยลงตัว ใกล้สนามบินสุวรรณภูมิและเมกาบางนา เหมาะสำหรับครอบครัวหรือทำงานโซนบางนา-สมุทรปราการ',
    images: [],
    views: 108,
    line_clicks: 7,
  },
];
