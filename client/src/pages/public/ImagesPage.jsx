import { useEffect, useState } from 'react';
import { Images } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import Modal from '../../components/Modal';
import api from '../../services/api';
import { resolveFileUrl } from '../../utils/format';
import { useLanguage } from '../../hooks/useLanguage';

export default function ImagesPage() {
  const { lang, t } = useLanguage();
  const [gallery, setGallery] = useState([]);
  const [activeImage, setActiveImage] = useState(null);

  useEffect(() => {
    let ignore = false;
    api
      .get('/gallery')
      .then((res) => {
        if (!ignore) setGallery(res.data.images || []);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
            <Images className="w-3.5 h-3.5" /> {t('public.imagesSectionTitle')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-display">
            {t('public.imagesSectionTitle')}
          </h1>
          <p className="text-slate-600 text-sm sm:text-base">
            {t('public.imagesSectionSubtitle')}
          </p>
        </div>

        {gallery.length > 0 ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {gallery.map((img) => {
              const caption = lang === 'am' ? img.titleAm || img.title : img.title || img.titleAm;
              return (
                <button
                  key={img._id}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all text-left"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img
                      src={resolveFileUrl(img.imageUrl)}
                      alt={caption || 'ALIF KG student photo'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  {(caption || img.description) && (
                    <div className="p-3.5">
                      {caption && (
                        <p className="font-bold text-sm text-slate-900 truncate">{caption}</p>
                      )}
                      {img.description && (
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {img.description}
                        </p>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-400">
            {t('public.noImagesYet')}
          </div>
        )}
      </section>

      <Modal
        isOpen={Boolean(activeImage)}
        onClose={() => setActiveImage(null)}
        title={
          (lang === 'am'
            ? activeImage?.titleAm || activeImage?.title
            : activeImage?.title || activeImage?.titleAm) || t('public.imagesSectionTitle')
        }
        maxWidth="max-w-2xl"
      >
        {activeImage && (
          <div className="space-y-3">
            <img
              src={resolveFileUrl(activeImage.imageUrl)}
              alt={activeImage.title || 'ALIF KG'}
              className="w-full max-h-[65vh] object-contain rounded-xl bg-slate-100"
            />
            {activeImage.description && (
              <p className="text-sm text-slate-600">{activeImage.description}</p>
            )}
          </div>
        )}
      </Modal>
    </PublicLayout>
  );
}
