// =====================================================================
// Supabase Client, Image Compression/Upload & LINE Link Helpers
// =====================================================================

import { CONFIG, isSupabaseConfigured } from './config.js';
import { formatMoney } from './sample-data.js';

let _client = null;

export async function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (_client) return _client;

  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  _client = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return _client;
}

export function buildLineMessage(property, refCode) {
  return `สนใจห้อง ${property.code} (${formatMoney(property.price)} บ./เดือน) จากเว็บไซต์ [REF: ${refCode}]`;
}

export function buildLineUrl(message) {
  const oa = (CONFIG.LINE_OA_ID || '').trim();
  if (!oa || oa === '@yourlineid') return null;
  const encodedId = encodeURIComponent(oa);
  const encodedMsg = encodeURIComponent(message);
  return `https://line.me/R/oaMessage/${encodedId}/?${encodedMsg}`;
}

/**
 * Compress & resize an image file in the browser before uploading from mobile.
 * Keeps uploads fast and well within Supabase Free Tier limits.
 */
export async function compressImage(file, maxWidth = 1280, quality = 0.82) {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG หรือ WebP)');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไม่สามารถประมวลผลรูปภาพนี้ได้'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('ย่อขนาดรูปภาพไม่สำเร็จ'));
              return;
            }
            resolve(blob);
          },
          'image/webp',
          quality
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadPropertyImage(supabase, file, propertyCode) {
  const blob = await compressImage(file);
  const safeCode = String(propertyCode || 'misc')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');
  const uniqueName = `${safeCode}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;

  const { error: uploadError } = await supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .upload(uniqueName, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .getPublicUrl(uniqueName);

  return data.publicUrl;
}

export function extractStoragePath(publicUrl) {
  const marker = `/storage/v1/object/public/${CONFIG.STORAGE_BUCKET}/`;
  const idx = String(publicUrl || '').indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}
