const copy = {
  de: {
    request: 'Termin anfragen',
    duration: '120 Minuten',
    location: 'Hausbesuch in Bonn und Umgebung',
    confirmation: 'Wählen Sie Datum und Uhrzeit für Ihre Anfrage. Der Termin ist erst nach Bestätigung verbindlich.',
  },
  en: {
    request: 'Request an appointment',
    duration: '120 minutes',
    location: 'Home visit in Bonn and the surrounding area',
    confirmation: 'Choose a date and time for your request. Your appointment is final once confirmed.',
  },
  tr: {
    request: 'Randevu talep et',
    duration: '120 dakika',
    location: 'Bonn ve çevresinde ev ziyareti',
    confirmation: 'Talebiniz için tarih ve saat seçin. Randevunuz onaylandıktan sonra kesinleşir.',
  },
};

export function appointmentCopy(locale?: string) {
  return locale === 'en' ? copy.en : locale === 'tr' ? copy.tr : copy.de;
}
