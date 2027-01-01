import { useEffect, useState } from 'react';
import { ImagePlus, Trash2, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { formatDate, resolveFileUrl } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function AdminGallery() {
  const { lang, t } = useLanguage();
  const [images, setImages] = useState([]);
  const [title, setTitle] = useState('');
  const [titleAm, setTitleAm] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [tick, setTick] = useState(0);

  const refresh = () => setTick((tk) => tk + 1);

  useEffect(() => {
    let ignore = false;
    api.get('/gallery').then((res) => {
      if (!ignore) setImages(res.data.images || []);
    });
    return () => {
      ignore = true;
    };
  }, [tick]);

  async function handleUpload(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    if (!file) {
      setError(t('gallery.selectRequired'));
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      if (title) fd.append('title', title);
      if (titleAm) fd.append('titleAm', titleAm);
      if (description) fd.append('description', description);

      const res = await api.post('/gallery', fd);
      setMsg(res.data.message);
      setTitle('');
      setTitleAm('');
      setDescription('');
      setFile(null);
      refresh();
    } catch (err) {
      setError(err.response?.data?.message || t('gallery.uploadFailed'));
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(img) {
    if (!window.confirm(t('gallery.confirmDelete'))) return;
    await api.delete(`/gallery/${img._id}`);
    refresh();
  }

  return (
    <DashboardLayout title={t('gallery.pageTitle')}>
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <ImagePlus className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              {t('gallery.uploadTitle')}
            </h2>
          </div>

          {msg && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('gallery.titleEnLabel')}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('gallery.titlePlaceholder')}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  {t('gallery.titleAmLabel')}
                </label>
                <input
                  type="text"
                  value={titleAm}
                  onChange={(e) => setTitleAm(e.target.value)}
                  placeholder={t('gallery.titleAmPlaceholder')}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                {t('gallery.descLabel')}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="flex flex-col items-center justify-center gap-2 px-4 py-6 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 text-sm text-slate-700 cursor-pointer hover:bg-emerald-50 transition-colors">
                <Upload className="w-6 h-6 text-emerald-600" />
                <span className="font-semibold">
                  {file ? file.name : t('gallery.selectImage')}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
            >
              <ImagePlus className="w-4 h-4" />
              {uploading ? t('gallery.uploading') : t('gallery.uploadBtn')}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 font-display">
            {t('gallery.currentPhotos', { count: images.length })}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {images.map((img) => {
              const caption = lang === 'am' ? img.titleAm || img.title : img.title || img.titleAm;
              return (
                <div
                  key={img._id}
                  className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                    <img
                      src={resolveFileUrl(img.imageUrl)}
                      alt={caption || 'Student photo'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 flex-1 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {caption || 'ALIF KG'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDate(img.createdAt, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(img)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t('gallery.deleteBtn')}
                    </button>
                  </div>
                </div>
              );
            })}
            {images.length === 0 && (
              <p className="col-span-full text-center text-slate-400 py-8 text-sm">
                {t('gallery.noPhotos')}
              </p>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
