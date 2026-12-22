// =====================================================================
// Protected Agent Admin Panel (/admin/index.html)
// Handles Google OAuth (Gmail), admin_users allowlist check,
// property CRUD, compressed mobile photo upload, and Lead/Ref Code Logs.
// =====================================================================

import { CONFIG } from './config.js';
import {
  ZONE_LABELS,
  TYPE_LABELS,
  REQUEST_TYPE_LABELS,
  SAMPLE_PROPERTIES,
  formatMoney,
  escapeHtml,
  formatThaiDateTime,
} from './sample-data.js';
import { getSupabase, uploadPropertyImage, extractStoragePath } from './supabase.js';

let supabase = null;
let demoMode = false;
let currentUser = null;
let properties = [];
let leadLogs = [];
let currentFormImages = [];
let pendingRemovalUrls = [];

// ==================== UI HELPERS ====================
function showToast(title, body) {
  const el = document.getElementById('toast');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastBody').textContent = body;
  el.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 4200);
}

function showView(name) {
  ['loadingState', 'loginView', 'deniedView', 'dashboardView'].forEach((id) => {
    document.getElementById(id).classList.toggle('hidden', id !== name);
  });
  const showSignOut = name === 'dashboardView' && !demoMode && Boolean(currentUser);
  document.getElementById('signOutBtn').classList.toggle('hidden', !showSignOut);
}

function applyConfigLabels() {
  document.getElementById('brandShort').textContent = CONFIG.BRAND_SHORT;
  const pct = Math.round(CONFIG.COMMISSION_SHARE_RATE * 100);
  document.getElementById('shareRateBadge').textContent = `ค่าเริ่มต้น: ${pct}%`;
}

// ==================== AUTH FLOW ====================
async function initAuth() {
  applyConfigLabels();

  try {
    supabase = await getSupabase();
  } catch (err) {
    console.warn('Supabase init failed:', err);
    supabase = null;
  }

  if (!supabase) {
    document.getElementById('notConfiguredBox').classList.remove('hidden');
    document.getElementById('demoPreviewAction').classList.remove('hidden');
    document.getElementById('googleSignInBtn').disabled = true;
    document.getElementById('googleSignInBtn').classList.add('opacity-50', 'cursor-not-allowed');
    showView('loginView');
    return;
  }

  supabase.auth.onAuthStateChange(async (_event, session) => {
    currentUser = session?.user || null;
    await evaluateSession(currentUser);
  });

  const { data } = await supabase.auth.getSession();
  currentUser = data?.session?.user || null;
  await evaluateSession(currentUser);
}

async function evaluateSession(user) {
  if (!user) {
    document.getElementById('adminUserLabel').textContent = 'จัดการห้องเช่า & ติดตาม Ref Code';
    showView('loginView');
    return;
  }

  document.getElementById('adminUserLabel').textContent = user.email || 'เข้าสู่ระบบแล้ว';

  const { data: isAdmin, error } = await supabase.rpc('is_admin');
  if (error || !isAdmin) {
    document.getElementById('deniedEmailText').textContent = user.email || '(ไม่พบอีเมล)';
    showView('deniedView');
    return;
  }

  demoMode = false;
  document.getElementById('adminDemoBanner').classList.add('hidden');
  showView('dashboardView');
  await refreshAllData();
}

async function handleGoogleSignIn() {
  if (!supabase) return;
  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  if (error) {
    showToast('เข้าสู่ระบบไม่สำเร็จ', error.message);
  }
}

async function handleSignOut() {
  if (!supabase) return;
  await supabase.auth.signOut();
  currentUser = null;
  showView('loginView');
}

function enterDemoAdmin() {
  demoMode = true;
  document.getElementById('adminUserLabel').textContent = 'โหมดตัวอย่าง (Demo Preview)';
  document.getElementById('adminDemoBanner').classList.remove('hidden');
  properties = SAMPLE_PROPERTIES.map((p) => ({
    commission_share_pct: Math.round(CONFIG.COMMISSION_SHARE_RATE * 100),
    ...p,
  }));
  leadLogs = [
    { id: 1, ref_code: '#W8842', property_code: 'TU-104', request_type: 'LINE_CLICK', note: 'กดทัก LINE จากหน้าเว็บไซต์', rent_snapshot: 8500, commission_share_pct: 20, status: 'CONTACTED', created_at: new Date().toISOString() },
    { id: 2, ref_code: '#W8839', property_code: 'BU-208', request_type: 'LINE_CLICK', note: 'นัดดูห้องวันเสาร์ 14:00 น.', rent_snapshot: 11500, commission_share_pct: 15, status: 'SCHEDULED', created_at: new Date().toISOString() },
    { id: 3, ref_code: '#W8817', property_code: 'BU-199', request_type: 'LINE_CLICK', note: 'ปิดสัญญาเช่า 1 ปีเรียบร้อย', rent_snapshot: 9000, commission_share_pct: 25, status: 'CLOSED', created_at: new Date().toISOString() },
  ];
  showView('dashboardView');
  renderAdmin();
}

function getDefaultSharePct() {
  return Math.round(CONFIG.COMMISSION_SHARE_RATE * 100);
}

// ==================== DATA FETCH ====================
async function refreshAllData() {
  if (demoMode || !supabase) {
    renderAdmin();
    return;
  }

  const [propRes, leadRes] = await Promise.all([
    supabase.from('properties').select('*').order('created_at', { ascending: false }),
    supabase.from('lead_logs').select('*').order('created_at', { ascending: false }).limit(200),
  ]);

  if (propRes.error) {
    showToast('โหลดรายการทรัพย์ไม่สำเร็จ', propRes.error.message);
  } else {
    properties = propRes.data || [];
  }

  if (leadRes.error) {
    showToast('โหลด Lead Log ไม่สำเร็จ', leadRes.error.message);
  } else {
    leadLogs = leadRes.data || [];
  }

  renderAdmin();
}

// ==================== RENDER DASHBOARD ====================
function renderAdmin() {
  const defaultPct = getDefaultSharePct();
  const total = properties.length;
  const avail = properties.filter((p) => p.status === 'AVAILABLE').length;
  const totalClicks = properties.reduce((s, p) => s + Number(p.line_clicks || 0), 0);
  const closedShare = leadLogs
    .filter((l) => l.status === 'CLOSED')
    .reduce((s, l) => {
      const pct = l.commission_share_pct ?? defaultPct;
      return s + Math.round(Number(l.rent_snapshot || 0) * (Number(pct) / 100));
    }, 0);

  document.getElementById('adminKpis').innerHTML = `
    <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-4 shadow-sm">
      <div class="text-xs text-[var(--muted-foreground)]">ทรัพย์ทั้งหมด</div>
      <div class="text-2xl font-bold mt-1 tabular-nums">${total}</div>
    </div>
    <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-4 shadow-sm">
      <div class="text-xs text-[var(--muted-foreground)]">พร้อมเข้าอยู่</div>
      <div class="text-2xl font-bold mt-1 text-emerald-600 tabular-nums">${avail}</div>
    </div>
    <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-4 shadow-sm">
      <div class="text-xs text-[var(--muted-foreground)]">ยอดกดทัก LINE รวม</div>
      <div class="text-2xl font-bold mt-1 text-[var(--primary)] tabular-nums">${totalClicks}</div>
    </div>
    <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] p-4 shadow-sm">
      <div class="text-xs text-[var(--muted-foreground)]">ส่วนแบ่งปิดเคสรวม</div>
      <div class="text-2xl font-bold mt-1 tabular-nums">${formatMoney(closedShare)} ฿</div>
    </div>
  `;

  const tbody = document.getElementById('adminTableBody');
  if (!properties.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="px-4 py-8 text-center text-[var(--muted-foreground)]">ยังไม่มีรายการทรัพย์ กด "+ เพิ่มห้อง / บ้านใหม่" ด้านบนเพื่อเริ่มต้น</td></tr>`;
  } else {
    tbody.innerHTML = properties
      .map((p) => {
        const photoCount = Array.isArray(p.images) ? p.images.filter(Boolean).length : 0;
        const sharePct = p.commission_share_pct ?? defaultPct;
        return `
          <tr class="hover:bg-[var(--background)]/70">
            <td class="px-4 py-3 font-mono font-semibold whitespace-nowrap">${escapeHtml(p.code)}</td>
            <td class="px-4 py-3 min-w-[200px]">
              <div class="font-medium">${escapeHtml(p.title)}</div>
              <div class="text-[var(--muted-foreground)]">${escapeHtml(TYPE_LABELS[p.type] || p.type)} • ${photoCount} รูป • ดู ${p.views || 0} ครั้ง • <span class="text-[var(--primary)] font-medium">ส่วนแบ่ง ${escapeHtml(sharePct)}%</span></div>
            </td>
            <td class="px-4 py-3 whitespace-nowrap">${escapeHtml(ZONE_LABELS[p.zone] || p.zone)}</td>
            <td class="px-4 py-3 whitespace-nowrap tabular-nums font-medium">${formatMoney(p.price)} ฿</td>
            <td class="px-4 py-3 whitespace-nowrap">
              <select data-prop-status="${p.id}"
                class="px-2.5 py-1 rounded-lg text-xs bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] cursor-pointer">
                <option value="AVAILABLE" ${p.status === 'AVAILABLE' ? 'selected' : ''}>พร้อมเข้าอยู่</option>
                <option value="RESERVED" ${p.status === 'RESERVED' ? 'selected' : ''}>ติดจอง</option>
                <option value="RENTED" ${p.status === 'RENTED' ? 'selected' : ''}>ปล่อยเช่าแล้ว</option>
                <option value="HIDDEN" ${p.status === 'HIDDEN' ? 'selected' : ''}>ซ่อน</option>
              </select>
            </td>
            <td class="px-4 py-3 text-right font-semibold tabular-nums">${p.line_clicks || 0}</td>
            <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
              <button type="button" data-edit-id="${p.id}" class="text-[var(--link)] hover:underline cursor-pointer">แก้ไข</button>
              <button type="button" data-delete-id="${p.id}" class="text-rose-600 hover:underline cursor-pointer">ลบ</button>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-prop-status]').forEach((sel) => {
      sel.addEventListener('change', () => handleStatusChange(Number(sel.dataset.propStatus), sel.value));
    });
    tbody.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => openEditForm(Number(btn.dataset.editId)));
    });
    tbody.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteProperty(Number(btn.dataset.deleteId)));
    });
  }

  const logList = document.getElementById('leadLogList');
  if (!leadLogs.length) {
    logList.innerHTML = `<div class="px-4 py-8 text-center text-xs text-[var(--muted-foreground)]">ยังไม่มีประวัติการทัก LINE หรือส่งฟอร์ม</div>`;
  } else {
    logList.innerHTML = leadLogs
      .map((l) => {
        const typeLabel = REQUEST_TYPE_LABELS[l.request_type] || l.request_type;
        const contactInfo = [l.customer_name, l.contact].filter(Boolean).join(' • ');
        const sharePct = l.commission_share_pct ?? defaultPct;
        const shareAmt = l.status === 'CLOSED' && Number(l.rent_snapshot) > 0
          ? Math.round(Number(l.rent_snapshot) * (Number(sharePct) / 100))
          : 0;
        return `
          <div class="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-start gap-2.5 min-w-0">
              <span class="font-mono font-semibold px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)] shrink-0">${escapeHtml(l.ref_code)}</span>
              <div class="min-w-0">
                <div class="font-medium">${escapeHtml(l.property_code)} — ${escapeHtml(typeLabel)} ${contactInfo ? `(${escapeHtml(contactInfo)})` : ''}</div>
                <div class="text-[var(--muted-foreground)]">
                  ${escapeHtml(formatThaiDateTime(l.created_at))} ${l.rent_snapshot > 0 ? `• ค่าเช่า ${formatMoney(l.rent_snapshot)} ฿` : ''} ${l.note ? `• ${escapeHtml(l.note)}` : ''}
                </div>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              ${shareAmt > 0 ? `<span class="font-semibold text-emerald-600 tabular-nums">~${formatMoney(shareAmt)} ฿</span>` : ''}
              <label class="inline-flex items-center gap-1 bg-[var(--background)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs" title="ปรับ % ส่วนแบ่งเฉพาะเคสนี้">
                <input type="number" step="0.5" min="0" max="100" value="${escapeHtml(sharePct)}"
                  data-lead-share="${l.id}"
                  class="w-12 bg-transparent text-right font-semibold tabular-nums focus:outline-none" />
                <span class="text-[var(--muted-foreground)]">%</span>
              </label>
              <select data-lead-status="${l.id}"
                class="px-2.5 py-1 rounded-lg text-xs bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] cursor-pointer">
                <option value="NEW" ${l.status === 'NEW' ? 'selected' : ''}>ลูกค้าใหม่</option>
                <option value="CONTACTED" ${l.status === 'CONTACTED' ? 'selected' : ''}>กำลังคุย</option>
                <option value="SCHEDULED" ${l.status === 'SCHEDULED' ? 'selected' : ''}>นัดดูห้องแล้ว</option>
                <option value="CLOSED" ${l.status === 'CLOSED' ? 'selected' : ''}>ปิดเคสแล้ว</option>
                <option value="CANCELLED" ${l.status === 'CANCELLED' ? 'selected' : ''}>ยกเลิก</option>
              </select>
            </div>
          </div>
        `;
      })
      .join('');

    logList.querySelectorAll('[data-lead-share]').forEach((input) => {
      input.addEventListener('change', () => handleLeadShareChange(Number(input.dataset.leadShare), input.value));
    });
    logList.querySelectorAll('[data-lead-status]').forEach((sel) => {
      sel.addEventListener('change', () => handleLeadStatusChange(Number(sel.dataset.leadStatus), sel.value));
    });
  }
}

// ==================== PROPERTY FORM & PHOTO UPLOAD ====================
function openAddForm() {
  const form = document.getElementById('propertyForm');
  form.reset();
  form.elements.id.value = '';
  form.elements.commission_share_pct.value = getDefaultSharePct();
  document.getElementById('propertyFormTitle').textContent = 'ลงประกาศทรัพย์ใหม่';
  currentFormImages = [];
  pendingRemovalUrls = [];
  renderImagePreviews();
  document.getElementById('propertyFormBox').classList.remove('hidden');
  document.getElementById('propertyFormBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openEditForm(id) {
  const p = properties.find((x) => Number(x.id) === Number(id));
  if (!p) return;
  const form = document.getElementById('propertyForm');
  form.elements.id.value = p.id;
  form.elements.code.value = p.code || '';
  form.elements.title.value = p.title || '';
  form.elements.zone.value = p.zone || 'TU';
  form.elements.type.value = p.type || 'CONDO';
  form.elements.status.value = p.status || 'AVAILABLE';
  form.elements.price.value = p.price || 0;
  form.elements.commission_share_pct.value = p.commission_share_pct ?? getDefaultSharePct();
  form.elements.deposit_months.value = p.deposit_months ?? 2;
  form.elements.advance_months.value = p.advance_months ?? 1;
  form.elements.water_rate.value = p.water_rate || '';
  form.elements.electric_rate.value = p.electric_rate || '';
  form.elements.area.value = p.area || 28;
  form.elements.bedrooms.value = p.bedrooms ?? 1;
  form.elements.bathrooms.value = p.bathrooms ?? 1;
  form.elements.floor.value = p.floor ?? 1;
  form.elements.distance.value = p.distance || '';
  form.elements.available_from.value = p.available_from || '';
  form.elements.amenities.value = Array.isArray(p.amenities) ? p.amenities.join(', ') : '';
  form.elements.description.value = p.description || '';
  form.elements.pet_friendly.checked = Boolean(p.pet_friendly);

  currentFormImages = Array.isArray(p.images) ? [...p.images] : [];
  pendingRemovalUrls = [];
  renderImagePreviews();
  document.getElementById('propertyFormTitle').textContent = `แก้ไขประกาศ: ${p.code}`;
  document.getElementById('propertyFormBox').classList.remove('hidden');
  document.getElementById('propertyFormBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closePropertyForm() {
  document.getElementById('propertyFormBox').classList.add('hidden');
}

function renderImagePreviews() {
  const grid = document.getElementById('imagePreviewGrid');
  if (!currentFormImages.length) {
    grid.innerHTML = `<div class="col-span-full text-xs text-[var(--muted-foreground)]">ยังไม่มีรูปภาพที่อัปโหลด (จะแสดงภาพตัวอย่าง Mockup แทน)</div>`;
    return;
  }

  grid.innerHTML = currentFormImages
    .map(
      (url, idx) => `
      <div class="relative aspect-square rounded-lg overflow-hidden border border-[var(--border)] bg-slate-100 group">
        <img src="${escapeHtml(url)}" alt="Preview ${idx + 1}" class="w-full h-full object-cover block" />
        ${idx === 0 ? '<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-black/70 text-white">ปก</span>' : ''}
        <button type="button" data-remove-img="${idx}"
          class="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-rose-700">
          ×
        </button>
        ${
          idx > 0
            ? `<button type="button" data-cover-img="${idx}" class="absolute bottom-1 left-1 right-1 py-0.5 rounded bg-black/65 text-white text-[11px] cursor-pointer hover:bg-black/80">ตั้งเป็นปก</button>`
            : ''
        }
      </div>`
    )
    .join('');

  grid.querySelectorAll('[data-remove-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeImg);
      const removed = currentFormImages.splice(idx, 1)[0];
      if (removed && removed.startsWith('http')) pendingRemovalUrls.push(removed);
      renderImagePreviews();
    });
  });

  grid.querySelectorAll('[data-cover-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.coverImg);
      const [picked] = currentFormImages.splice(idx, 1);
      currentFormImages.unshift(picked);
      renderImagePreviews();
    });
  });
}

async function handleImageFilesSelected(e) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  const statusEl = document.getElementById('uploadStatusText');
  statusEl.classList.remove('hidden');

  const formCode = document.getElementById('propertyForm').elements.code.value.trim() || 'property';

  if (demoMode || !supabase) {
    for (const file of files) {
      const previewUrl = URL.createObjectURL(file);
      currentFormImages.push(previewUrl);
    }
    statusEl.textContent = `โหมดตัวอย่าง: แสดงพรีวิว ${files.length} รูป (เชื่อม Supabase เพื่ออัปโหลดจริง)`;
    renderImagePreviews();
    e.target.value = '';
    return;
  }

  let okCount = 0;
  for (let i = 0; i < files.length; i++) {
    statusEl.textContent = `กำลังย่อขนาดและอัปโหลดรูปที่ ${i + 1}/${files.length}...`;
    try {
      const publicUrl = await uploadPropertyImage(supabase, files[i], formCode);
      currentFormImages.push(publicUrl);
      okCount++;
    } catch (err) {
      showToast('อัปโหลดรูปไม่สำเร็จ', err.message || files[i].name);
    }
  }

  statusEl.textContent = `อัปโหลดสำเร็จ ${okCount}/${files.length} รูป`;
  renderImagePreviews();
  e.target.value = '';
}

async function handleSaveProperty(e) {
  e.preventDefault();
  const btn = document.getElementById('savePropertyBtn');
  btn.disabled = true;
  btn.textContent = 'กำลังบันทึก...';

  const fd = new FormData(e.target);
  const id = String(fd.get('id') || '').trim();
  const amenities = String(fd.get('amenities') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const payload = {
    code: String(fd.get('code') || '').trim().toUpperCase(),
    title: String(fd.get('title') || '').trim(),
    zone: String(fd.get('zone') || 'TU'),
    type: String(fd.get('type') || 'CONDO'),
    status: String(fd.get('status') || 'AVAILABLE'),
    price: Number(fd.get('price') || 0),
    commission_share_pct: Math.min(100, Math.max(0, Number(fd.get('commission_share_pct') ?? getDefaultSharePct()))),
    deposit_months: Number(fd.get('deposit_months') || 2),
    advance_months: Number(fd.get('advance_months') || 1),
    water_rate: String(fd.get('water_rate') || 'ตามนิติบุคคล').trim(),
    electric_rate: String(fd.get('electric_rate') || 'ตามการไฟฟ้า').trim(),
    area: Number(fd.get('area') || 28),
    bedrooms: Number(fd.get('bedrooms') || 1),
    bathrooms: Number(fd.get('bathrooms') || 1),
    floor: Number(fd.get('floor') || 1),
    distance: String(fd.get('distance') || '').trim(),
    available_from: String(fd.get('available_from') || 'ว่างพร้อมเข้าอยู่ทันที').trim(),
    amenities,
    description: String(fd.get('description') || '').trim(),
    pet_friendly: fd.get('pet_friendly') === 'on',
    images: [...currentFormImages],
  };

  try {
    if (demoMode || !supabase) {
      if (id) {
        const idx = properties.findIndex((p) => Number(p.id) === Number(id));
        if (idx !== -1) properties[idx] = { ...properties[idx], ...payload };
      } else {
        properties.unshift({ id: Date.now(), ...payload, views: 0, line_clicks: 0 });
      }
      closePropertyForm();
      renderAdmin();
      showToast('บันทึกในโหมดตัวอย่างแล้ว', `${payload.code} (เชื่อม Supabase เพื่อบันทึกถาวร)`);
      return;
    }

    if (id) {
      const { error } = await supabase.from('properties').update(payload).eq('id', Number(id));
      if (error) throw error;
    } else {
      const { error } = await supabase.from('properties').insert(payload);
      if (error) throw error;
    }

    // Clean up removed images from Storage (best-effort)
    const pathsToRemove = pendingRemovalUrls.map(extractStoragePath).filter(Boolean);
    if (pathsToRemove.length) {
      await supabase.storage.from(CONFIG.STORAGE_BUCKET).remove(pathsToRemove);
    }

    closePropertyForm();
    await refreshAllData();
    showToast('บันทึกประกาศสำเร็จ', `${payload.code} แสดงผลที่หน้าลูกค้าเรียบร้อยแล้ว`);
  } catch (err) {
    showToast('บันทึกไม่สำเร็จ', err.message || 'ตรวจสอบข้อมูลหรือรหัสทรัพย์ซ้ำ');
  } finally {
    btn.disabled = false;
    btn.textContent = 'บันทึกประกาศ';
  }
}

async function handleStatusChange(id, newStatus) {
  const p = properties.find((x) => Number(x.id) === Number(id));
  if (!p) return;
  const old = p.status;
  p.status = newStatus;
  renderAdmin();

  if (demoMode || !supabase) {
    showToast(`อัปเดตสถานะ ${p.code} (Demo)`, `เปลี่ยนเป็น ${newStatus}`);
    return;
  }

  const { error } = await supabase.from('properties').update({ status: newStatus }).eq('id', id);
  if (error) {
    p.status = old;
    renderAdmin();
    showToast('อัปเดตไม่สำเร็จ', error.message);
  } else {
    showToast(`อัปเดตสถานะ ${p.code}`, 'บันทึกขึ้นฐานข้อมูลเรียบร้อย');
  }
}

async function handleDeleteProperty(id) {
  const p = properties.find((x) => Number(x.id) === Number(id));
  if (!p) return;
  if (!confirm(`ยืนยันลบประกาศ ${p.code} (${p.title}) ?`)) return;

  if (demoMode || !supabase) {
    properties = properties.filter((x) => Number(x.id) !== Number(id));
    renderAdmin();
    showToast(`ลบ ${p.code} (Demo)`, 'ลบออกจากหน้าตัวอย่างแล้ว');
    return;
  }

  const { error } = await supabase.from('properties').delete().eq('id', id);
  if (error) {
    showToast('ลบไม่สำเร็จ', error.message);
    return;
  }

  const paths = (p.images || []).map(extractStoragePath).filter(Boolean);
  if (paths.length) {
    await supabase.storage.from(CONFIG.STORAGE_BUCKET).remove(paths);
  }

  await refreshAllData();
  showToast(`ลบประกาศ ${p.code}`, 'ลบข้อมูลเรียบร้อยแล้ว');
}

async function handleLeadStatusChange(id, newStatus) {
  const l = leadLogs.find((x) => Number(x.id) === Number(id));
  if (!l) return;
  const old = l.status;
  l.status = newStatus;
  renderAdmin();

  if (demoMode || !supabase) {
    showToast(`อัปเดต Lead ${l.ref_code} (Demo)`, `เปลี่ยนเป็น ${newStatus}`);
    return;
  }

  const { error } = await supabase.from('lead_logs').update({ status: newStatus }).eq('id', id);
  if (error) {
    l.status = old;
    renderAdmin();
    showToast('อัปเดตไม่สำเร็จ', error.message);
  } else {
    showToast(`อัปเดต ${l.ref_code}`, 'บันทึกสถานะเรียบร้อยแล้ว');
  }
}

async function handleLeadShareChange(id, rawValue) {
  const l = leadLogs.find((x) => Number(x.id) === Number(id));
  if (!l) return;
  const parsed = Number(rawValue);
  if (Number.isNaN(parsed)) return;
  const clamped = Math.min(100, Math.max(0, parsed));
  const old = l.commission_share_pct;
  l.commission_share_pct = clamped;
  renderAdmin();

  if (demoMode || !supabase) {
    showToast(`ปรับส่วนแบ่ง ${l.ref_code} (Demo)`, `ตั้งค่าเป็น ${clamped}% แล้ว`);
    return;
  }

  const { error } = await supabase
    .from('lead_logs')
    .update({ commission_share_pct: clamped })
    .eq('id', id);
  if (error) {
    l.commission_share_pct = old;
    renderAdmin();
    showToast('บันทึก % ไม่สำเร็จ', error.message);
  } else {
    showToast(`บันทึกส่วนแบ่ง ${l.ref_code}`, `เปลี่ยนเป็น ${clamped}% เรียบร้อย`);
  }
}

// ==================== BIND EVENTS ====================
document.getElementById('googleSignInBtn').addEventListener('click', handleGoogleSignIn);
document.getElementById('signOutBtn').addEventListener('click', handleSignOut);
document.getElementById('deniedSignOutBtn').addEventListener('click', handleSignOut);
document.getElementById('enterDemoAdminBtn').addEventListener('click', enterDemoAdmin);

document.getElementById('openAddPropertyBtn').addEventListener('click', openAddForm);
document.getElementById('closeFormBtn').addEventListener('click', closePropertyForm);
document.getElementById('cancelFormBtn').addEventListener('click', closePropertyForm);
document.getElementById('propertyForm').addEventListener('submit', handleSaveProperty);
document.getElementById('imageFileInput').addEventListener('change', handleImageFilesSelected);
document.getElementById('refreshAdminBtn').addEventListener('click', refreshAllData);

initAuth();
