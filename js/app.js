// =====================================================================
// Customer Front-end Logic (index.html)
// Works seamlessly with Supabase OR Demo Fallback Mode
// =====================================================================

import { CONFIG } from './config.js';
import {
  ZONE_LABELS,
  TYPE_LABELS,
  STATUS_META,
  SAMPLE_PROPERTIES,
  formatMoney,
  genRefCode,
  escapeHtml,
  buildRoomSVG,
} from './sample-data.js';
import { getSupabase, buildLineMessage, buildLineUrl } from './supabase.js';

let supabase = null;
let properties = [];
let activeZone = 'ALL';
let activeProperty = null;
let selectedImageIdx = 0;

// ==================== UI HELPERS ====================
function showToast(title, body) {
  const el = document.getElementById('toast');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastBody').textContent = body;
  el.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 4200);
}

function renderCardMedia(p, scene) {
  const imgs = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  if (imgs.length > 0) {
    return `<img src="${escapeHtml(imgs[0])}" alt="${escapeHtml(p.title)}" loading="lazy" class="w-full h-full object-cover block" />`;
  }
  return buildRoomSVG(p, scene);
}

function applyBranding() {
  document.getElementById('brandShort').textContent = CONFIG.BRAND_SHORT;
  document.getElementById('brandName').textContent = CONFIG.BRAND_NAME;
  document.getElementById('brandSubtitle').textContent = CONFIG.BRAND_SUBTITLE;
}

// ==================== DATA LOADING ====================
async function loadProperties() {
  const badge = document.getElementById('dataSourceBadge');
  const demoBanner = document.getElementById('demoBanner');

  try {
    supabase = await getSupabase();
  } catch (err) {
    console.warn('Supabase init failed, falling back to demo data:', err);
    supabase = null;
  }

  if (!supabase) {
    properties = SAMPLE_PROPERTIES.map((p) => ({ ...p }));
    badge.textContent = 'โหมดตัวอย่าง (Demo Data)';
    demoBanner.classList.remove('hidden');
    renderZoneTabs();
    renderProperties();
    return;
  }

  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .neq('status', 'HIDDEN')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to load properties from Supabase:', error);
    properties = SAMPLE_PROPERTIES.map((p) => ({ ...p }));
    badge.textContent = 'โหลดจากฐานข้อมูลไม่สำเร็จ (แสดงข้อมูลตัวอย่าง)';
    demoBanner.classList.remove('hidden');
    showToast('เชื่อมต่อฐานข้อมูลไม่ได้', error.message || 'กรุณาตรวจสอบ Supabase URL/Key และ schema.sql');
  } else {
    properties = data || [];
    badge.textContent = 'อัปเดตสถานะห้องว่างจริงจากฐานข้อมูล';
    demoBanner.classList.add('hidden');
  }

  renderZoneTabs();
  renderProperties();
}

// ==================== ZONE TABS & FILTERS ====================
function renderZoneTabs() {
  const container = document.getElementById('zoneTabs');
  container.innerHTML = Object.entries(ZONE_LABELS)
    .map(([key, label]) => {
      const active = activeZone === key;
      const count =
        key === 'ALL'
          ? properties.length
          : properties.filter((p) => p.zone === key).length;
      return `
        <button data-zone="${key}" type="button"
          class="zone-tab px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer border ${
            active
              ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] shadow-sm'
              : 'bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]'
          }">
          ${escapeHtml(label)} <span class="opacity-75 ml-1">(${count})</span>
        </button>
      `;
    })
    .join('');

  container.querySelectorAll('.zone-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeZone = btn.dataset.zone;
      renderZoneTabs();
      renderProperties();
    });
  });
}

function resetFilters() {
  activeZone = 'ALL';
  document.getElementById('searchInput').value = '';
  document.getElementById('typeFilter').value = 'ALL';
  document.getElementById('priceFilter').value = '999999';
  document.getElementById('availableOnlyToggle').checked = false;
  document.getElementById('petFilterToggle').checked = false;
  renderZoneTabs();
  renderProperties();
}

function renderProperties() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const type = document.getElementById('typeFilter').value;
  const maxPrice = Number(document.getElementById('priceFilter').value);
  const availOnly = document.getElementById('availableOnlyToggle').checked;
  const petOnly = document.getElementById('petFilterToggle').checked;

  const filtered = properties.filter((p) => {
    if (activeZone !== 'ALL' && p.zone !== activeZone) return false;
    if (type !== 'ALL' && p.type !== type) return false;
    if (Number(p.price) > maxPrice) return false;
    if (availOnly && p.status !== 'AVAILABLE') return false;
    if (petOnly && !p.pet_friendly) return false;
    if (
      q &&
      !(
        (p.title || '').toLowerCase().includes(q) ||
        (p.code || '').toLowerCase().includes(q) ||
        (p.distance || '').toLowerCase().includes(q)
      )
    ) {
      return false;
    }
    return true;
  });

  document.getElementById('resultCount').textContent = `พบ ${filtered.length} รายการ`;
  const grid = document.getElementById('propertyGrid');

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="col-span-full rounded-2xl bg-[var(--card)] border border-[var(--border)] p-10 text-center space-y-2">
        <div class="text-sm font-semibold">ไม่พบห้องหรือบ้านที่ตรงกับเงื่อนไข</div>
        <p class="text-xs text-[var(--muted-foreground)]">ลองขยายช่วงราคา หรือกดล้างตัวกรองเพื่อดูทั้งหมด</p>
        <button id="emptyResetBtn" type="button" class="mt-2 px-4 py-2 rounded-lg text-xs font-medium bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer">
          ดูทั้งหมด
        </button>
      </div>
    `;
    document.getElementById('emptyResetBtn')?.addEventListener('click', resetFilters);
    return;
  }

  grid.innerHTML = filtered
    .map((p) => {
      const st = STATUS_META[p.status] || STATUS_META.AVAILABLE;
      const photoCount = Array.isArray(p.images) ? p.images.filter(Boolean).length : 0;
      return `
        <article class="rounded-2xl bg-[var(--card)] border border-[var(--border)] overflow-hidden flex flex-col hover:border-[var(--primary)] hover:shadow-md transition shadow-sm">
          <div class="relative aspect-[16/10] w-full overflow-hidden cursor-pointer bg-slate-100" data-open-id="${p.id}">
            ${renderCardMedia(p, (p.available_from || '').includes('พร้อมเข้า') ? 'พร้อมเข้าอยู่' : TYPE_LABELS[p.type])}
            <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-sm ${st.cls}">
                ${escapeHtml(st.label)}
              </span>
            </div>
            <div class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-xs font-mono font-semibold bg-black/60 text-white backdrop-blur-sm">
              ${escapeHtml(p.code)}
            </div>
            ${
              photoCount > 1
                ? `<div class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md text-xs bg-black/60 text-white backdrop-blur-sm">${photoCount} รูป</div>`
                : ''
            }
          </div>

          <div class="p-4 flex flex-col flex-1 gap-2.5">
            <div>
              <div class="flex items-center justify-between gap-2 text-xs text-[var(--muted-foreground)] mb-1">
                <span>${escapeHtml(ZONE_LABELS[p.zone] || p.zone)}</span>
                <span>${escapeHtml(p.area)} ตร.ม. • ${escapeHtml(p.bedrooms)} นอน</span>
              </div>
              <h3 class="text-sm font-bold leading-snug line-clamp-2 cursor-pointer hover:text-[var(--primary)] transition" data-open-id="${p.id}">
                ${escapeHtml(p.title)}
              </h3>
              <p class="text-xs text-[var(--muted-foreground)] mt-1">${escapeHtml(p.distance)}</p>
            </div>

            <div class="flex flex-wrap gap-1.5 text-xs">
              <span class="px-2 py-0.5 rounded-md bg-[var(--background)] border border-[var(--card-border)]">${escapeHtml(TYPE_LABELS[p.type] || p.type)}</span>
              ${
                p.pet_friendly
                  ? '<span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">เลี้ยงสัตว์ได้</span>'
                  : ''
              }
            </div>

            <div class="mt-auto pt-3 border-t border-[var(--card-border)] flex items-end justify-between gap-2">
              <div>
                <div class="text-lg font-bold leading-none tabular-nums">${formatMoney(p.price)}</div>
                <div class="text-xs text-[var(--muted-foreground)] mt-1">บาท / เดือน</div>
              </div>
              <div class="flex gap-1.5">
                <button type="button" data-open-id="${p.id}"
                  class="px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border)] hover:border-[var(--primary)] transition cursor-pointer">
                  รายละเอียด
                </button>
                <button type="button" data-line-id="${p.id}"
                  class="px-3 py-2 rounded-lg text-xs font-semibold bg-[#06C755] text-white hover:opacity-90 transition cursor-pointer">
                  ทัก LINE
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-open-id]').forEach((el) => {
    el.addEventListener('click', () => openDetail(Number(el.dataset.openId)));
  });
  grid.querySelectorAll('[data-line-id]').forEach((btn) => {
    btn.addEventListener('click', () => handleLineClick(Number(btn.dataset.lineId)));
  });
}

// ==================== DETAIL MODAL ====================
async function openDetail(id) {
  const p = properties.find((x) => Number(x.id) === Number(id));
  if (!p) return;

  activeProperty = p;
  selectedImageIdx = 0;
  p.views = Number(p.views || 0) + 1;

  if (supabase) {
    supabase.rpc('increment_property_view', { p_id: p.id }).then(({ error }) => {
      if (error) console.warn('View increment error:', error.message);
    });
  }

  renderDetailModal();
  document.getElementById('detailModal').classList.remove('hidden');
}

function renderDetailModal() {
  const p = activeProperty;
  if (!p) return;
  const st = STATUS_META[p.status] || STATUS_META.AVAILABLE;
  const imgs = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  const hasRealImages = imgs.length > 0;
  const scenes = ['ห้องนั่งเล่น', 'ห้องนอน', 'มุมครัว', 'ส่วนกลาง'];
  const previewRef = genRefCode();
  const previewMsg = buildLineMessage(p, previewRef);

  const heroMedia = hasRealImages
    ? `<img src="${escapeHtml(imgs[selectedImageIdx] || imgs[0])}" alt="${escapeHtml(p.title)}" class="w-full h-full object-cover block" />`
    : buildRoomSVG(p, scenes[selectedImageIdx] || scenes[0]);

  const galleryControls = hasRealImages
    ? imgs
        .map(
          (_, idx) => `
          <button type="button" data-gallery-idx="${idx}"
            class="px-2.5 py-1 rounded-lg text-xs cursor-pointer transition ${
              idx === selectedImageIdx ? 'bg-white text-black font-semibold' : 'bg-black/45 text-white hover:bg-black/65'
            }">
            รูปที่ ${idx + 1}
          </button>`
        )
        .join('')
    : scenes
        .map(
          (s, idx) => `
          <button type="button" data-gallery-idx="${idx}"
            class="px-2.5 py-1 rounded-lg text-xs cursor-pointer transition ${
              idx === selectedImageIdx ? 'bg-white text-black font-semibold' : 'bg-black/45 text-white hover:bg-black/65'
            }">
            ${s}
          </button>`
        )
        .join('');

  document.getElementById('detailModalContent').innerHTML = `
    <div class="relative aspect-[16/9] w-full overflow-hidden rounded-t-2xl bg-slate-100">
      ${heroMedia}
      <button id="closeDetailX" type="button"
        class="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center text-lg leading-none cursor-pointer hover:bg-black/75">
        ×
      </button>
      <div class="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
        ${galleryControls}
      </div>
    </div>

    <div class="p-5 space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="font-mono font-semibold px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">${escapeHtml(p.code)}</span>
            <span class="px-2 py-0.5 rounded-full font-semibold ${st.cls}">${escapeHtml(st.label)}</span>
            <span class="text-[var(--muted-foreground)]">${escapeHtml(ZONE_LABELS[p.zone] || p.zone)}</span>
          </div>
          <h2 class="text-lg font-bold leading-snug">${escapeHtml(p.title)}</h2>
          <p class="text-xs text-[var(--muted-foreground)]">${escapeHtml(p.distance)} • ${escapeHtml(p.available_from)}</p>
        </div>
        <div class="text-left sm:text-right">
          <div class="text-2xl font-bold tabular-nums">${formatMoney(p.price)} ฿</div>
          <div class="text-xs text-[var(--muted-foreground)]">ต่อเดือน</div>
        </div>
      </div>

      <p class="text-sm text-[var(--muted-foreground)] leading-relaxed whitespace-pre-line">${escapeHtml(p.description)}</p>

      <div class="rounded-xl bg-[var(--background)] border border-[var(--border)] p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <div class="text-[var(--muted-foreground)]">เงินประกัน</div>
          <div class="font-semibold mt-0.5">${escapeHtml(p.deposit_months)} เดือน (${formatMoney(p.price * p.deposit_months)} ฿)</div>
        </div>
        <div>
          <div class="text-[var(--muted-foreground)]">ค่าเช่าล่วงหน้า</div>
          <div class="font-semibold mt-0.5">${escapeHtml(p.advance_months)} เดือน (${formatMoney(p.price * p.advance_months)} ฿)</div>
        </div>
        <div>
          <div class="text-[var(--muted-foreground)]">ค่าน้ำ</div>
          <div class="font-semibold mt-0.5">${escapeHtml(p.water_rate)}</div>
        </div>
        <div>
          <div class="text-[var(--muted-foreground)]">ค่าไฟ</div>
          <div class="font-semibold mt-0.5">${escapeHtml(p.electric_rate)}</div>
        </div>
      </div>

      ${
        Array.isArray(p.amenities) && p.amenities.length
          ? `
        <div>
          <div class="text-xs font-semibold mb-2">สิ่งอำนวยความสะดวก</div>
          <div class="flex flex-wrap gap-1.5">
            ${p.amenities
              .map(
                (a) => `<span class="px-2.5 py-1 rounded-lg text-xs bg-[var(--background)] border border-[var(--card-border)]">${escapeHtml(a)}</span>`
              )
              .join('')}
          </div>
        </div>`
          : ''
      }

      <div class="rounded-xl border border-dashed border-[var(--primary)] bg-[var(--secondary)]/60 p-3.5 space-y-1">
        <div class="text-xs font-semibold text-[var(--primary)]">ข้อความที่จะแนบเข้า LINE อัตโนมัติ (ใช้ติดตามส่วนแบ่ง):</div>
        <div class="text-xs font-mono bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-[var(--foreground)] break-words">
          ${escapeHtml(previewMsg)}
        </div>
      </div>

      <div class="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--card-border)]">
        <button id="closeDetailBtn" type="button" class="px-4 py-2.5 rounded-xl text-xs border border-[var(--border)] cursor-pointer">ปิดหน้าต่าง</button>
        <button id="modalLineBtn" type="button"
          class="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#06C755] text-white hover:opacity-90 transition cursor-pointer">
          สนใจห้องนี้ ทัก LINE
        </button>
      </div>
    </div>
  `;

  document.getElementById('closeDetailX').addEventListener('click', closeDetail);
  document.getElementById('closeDetailBtn').addEventListener('click', closeDetail);
  document.getElementById('modalLineBtn').addEventListener('click', () => handleLineClick(p.id, previewRef));
  document.querySelectorAll('[data-gallery-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedImageIdx = Number(btn.dataset.galleryIdx);
      renderDetailModal();
    });
  });
}

function closeDetail() {
  document.getElementById('detailModal').classList.add('hidden');
  activeProperty = null;
}

async function handleLineClick(id, customRef) {
  const p = properties.find((x) => Number(x.id) === Number(id));
  if (!p) return;

  const refCode = customRef || genRefCode();
  const msg = buildLineMessage(p, refCode);
  p.line_clicks = Number(p.line_clicks || 0) + 1;

  if (supabase) {
    const { error } = await supabase.rpc('record_line_click', {
      p_property_id: p.id,
      p_ref_code: refCode,
    });
    if (error) {
      console.warn('record_line_click error:', error.message);
    }
  }

  try {
    await navigator.clipboard.writeText(msg);
  } catch {
    // Ignore clipboard denial on non-HTTPS/older browsers
  }

  const lineUrl = buildLineUrl(msg);
  if (lineUrl) {
    showToast(`กำลังเปิด LINE (${refCode})`, 'คัดลอกข้อความแนบรหัสห้องไว้ให้แล้ว');
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
  } else {
    showToast(
      `บันทึกแล้ว (${refCode})`,
      'ตั้งค่า LINE_OA_ID จริงใน js/config.js เพื่อให้กดเปิดแอป LINE อัตโนมัติ (คัดลอกข้อความให้แล้วครับ)'
    );
  }
}

// ==================== LEAD FORM ====================
function openLeadModal() {
  document.getElementById('leadModal').classList.remove('hidden');
}

function closeLeadModal() {
  document.getElementById('leadModal').classList.add('hidden');
}

async function handleSubmitLead(e) {
  e.preventDefault();
  const btn = document.getElementById('submitLeadBtn');
  btn.disabled = true;
  btn.textContent = 'กำลังบันทึก...';

  const fd = new FormData(e.target);
  const refCode = genRefCode();
  const reqType = String(fd.get('requestType') || 'FIND_ROOM');

  try {
    if (supabase) {
      const { error } = await supabase.from('lead_logs').insert({
        ref_code: refCode,
        property_code: reqType === 'LIST_PROPERTY' ? 'ฝากปล่อยเช่า' : 'หาห้องเช่า',
        request_type: reqType,
        customer_name: String(fd.get('name') || '').trim(),
        contact: String(fd.get('contact') || '').trim(),
        note: String(fd.get('note') || '').trim(),
        rent_snapshot: 0,
        status: 'NEW',
      });
      if (error) throw error;
    }

    e.target.reset();
    closeLeadModal();
    showToast(
      `ส่งคำขอสำเร็จ! รหัส ${refCode}`,
      supabase
        ? 'บันทึกลงฐานข้อมูลเรียบร้อยแล้ว นายหน้าจะติดต่อกลับโดยเร็วครับ'
        : 'โหมดตัวอย่าง: แสดงผลจำลอง (เชื่อม Supabase เพื่อบันทึกจริง)'
    );
  } catch (err) {
    showToast('ส่งข้อมูลไม่สำเร็จ', err.message || 'กรุณาลองใหม่อีกครั้ง');
  } finally {
    btn.disabled = false;
    btn.textContent = 'ส่งข้อมูลให้นายหน้า';
  }
}

// ==================== INIT ====================
function bindEvents() {
  document.getElementById('searchInput').addEventListener('input', renderProperties);
  document.getElementById('typeFilter').addEventListener('change', renderProperties);
  document.getElementById('priceFilter').addEventListener('change', renderProperties);
  document.getElementById('availableOnlyToggle').addEventListener('change', renderProperties);
  document.getElementById('petFilterToggle').addEventListener('change', renderProperties);
  document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);

  document.getElementById('openLeadBtn').addEventListener('click', openLeadModal);
  document.getElementById('heroLeadBtn').addEventListener('click', openLeadModal);
  document.getElementById('closeLeadBtn').addEventListener('click', closeLeadModal);
  document.getElementById('cancelLeadBtn').addEventListener('click', closeLeadModal);
  document.getElementById('leadForm').addEventListener('submit', handleSubmitLead);

  // Close modals on backdrop click
  document.getElementById('detailModal').addEventListener('click', (e) => {
    if (e.target.id === 'detailModal') closeDetail();
  });
  document.getElementById('leadModal').addEventListener('click', (e) => {
    if (e.target.id === 'leadModal') closeLeadModal();
  });
}

applyBranding();
bindEvents();
loadProperties();
