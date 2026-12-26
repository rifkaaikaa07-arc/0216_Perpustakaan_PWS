// Upload gambar ke Supabase Storage (cloud storage, opsional).
// File tidak boleh disimpan di disk karena disk Vercel bersifat sementara.
const crypto = require('crypto');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const config = require('./config');
const { AppError } = require('../middleware/errorMiddleware');

let client;

const getClient = () => {
  if (!config.supabase.url || !config.supabase.serviceKey) {
    throw new AppError('Cloud storage belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_KEY)', 503);
  }
  if (!client) client = createClient(config.supabase.url, config.supabase.serviceKey);
  return client;
};

// Mengunggah gambar, mengembalikan URL publik
exports.uploadImage = async (file, folder = 'buku') => {
  const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
  const filePath = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

  const { error } = await getClient()
    .storage.from(config.supabase.bucket)
    .upload(filePath, file.buffer, { contentType: file.mimetype });
  if (error) throw new AppError(`Gagal mengunggah file: ${error.message}`, 502);

  const { data } = getClient().storage.from(config.supabase.bucket).getPublicUrl(filePath);
  return data.publicUrl;
};

// Menghapus file lama berdasarkan URL publiknya (gagal menghapus tidak menggagalkan request)
exports.removeImage = async (url) => {
  if (!url) return;
  try {
    const marker = `/${config.supabase.bucket}/`;
    const index = url.indexOf(marker);
    if (index === -1) return;
    await getClient()
      .storage.from(config.supabase.bucket)
      .remove([url.slice(index + marker.length)]);
  } catch (err) {
    console.error('Gagal menghapus file lama:', err.message);
  }
};
