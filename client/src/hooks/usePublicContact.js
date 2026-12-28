import { useEffect, useState } from 'react';
import api from '../services/api';
import { useLanguage } from './useLanguage';

export function usePublicContact() {
  const { lang, t } = useLanguage();
  const [raw, setRaw] = useState(null);

  useEffect(() => {
    let ignore = false;
    api
      .get('/settings/contact')
      .then((res) => {
        if (!ignore && res.data?.contact) {
          setRaw(res.data.contact);
        }
      })
      .catch(() => {
        // Fallback to localized defaults
      });
    return () => {
      ignore = true;
    };
  }, []);

  const location =
    lang === 'am'
      ? raw?.campusLocationAm || raw?.campusLocation || t('public.contactCampusVal')
      : raw?.campusLocation || t('public.contactCampusVal');

  const phone = raw?.phone || t('public.contactPhoneVal');
  const email = raw?.email || t('public.contactEmailVal');

  const hours =
    lang === 'am'
      ? raw?.officeHoursAm || raw?.officeHours || t('public.contactHoursVal')
      : raw?.officeHours || t('public.contactHoursVal');

  return { raw, location, phone, email, hours };
}
