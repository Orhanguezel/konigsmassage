-- Update the existing public content in the Königsmassage database.
-- Review target rows and back them up before applying this update.
SET NAMES utf8mb4;
START TRANSACTION;

UPDATE faqs_i18n SET answer = CASE locale
  WHEN 'de' THEN 'Anastasia König kommt für Ihre Massage zu Ihnen nach Hause. Die Sitzungen finden ausschließlich als Hausbesuch in Bonn und Umgebung statt. Vor Beginn gibt es ein kurzes Vorgespräch.'
  WHEN 'en' THEN 'Anastasia König comes to your home for your massage. Sessions are available exclusively as home visits in Bonn and the surrounding area. We start with a short conversation.'
  WHEN 'tr' THEN 'Anastasia König masaj için evinize gelir. Seanslar yalnızca Bonn ve çevresinde ev ziyareti olarak gerçekleşir. Masaj öncesinde kısa bir görüşme yapılır.'
  ELSE answer END
WHERE faq_id = '11111111-1111-1111-1111-111111111111' AND locale IN ('de', 'en', 'tr');

UPDATE faqs_i18n SET answer = CASE locale
  WHEN 'de' THEN 'Eine Sitzung dauert 120 Minuten. Dazu gehören ein kurzes Vorgespräch und eine energetische Entspannungsmassage, die sich an Ihrem Wohlbefinden und Ihren Grenzen orientiert.'
  WHEN 'en' THEN 'A session lasts 120 minutes. It includes a short conversation and an energetic relaxation massage tailored to your comfort and boundaries.'
  WHEN 'tr' THEN 'Bir seans 120 dakika sürer. Süreye kısa bir ön görüşme ve rahatlığınıza, sınırlarınıza göre uygulanan enerjetik rahatlama masajı dahildir.'
  ELSE answer END
WHERE faq_id = '33333333-3333-3333-3333-333333333333' AND locale IN ('de', 'en', 'tr');

UPDATE faqs_i18n SET answer = CASE locale
  WHEN 'de' THEN 'Tragen Sie bequeme Kleidung und sorgen Sie zu Hause für einen ruhigen Platz für die Massage. Sprechen Sie im Vorgespräch bitte über Ihre Bedürfnisse und Grenzen.'
  WHEN 'en' THEN 'Wear comfortable clothing and set aside a quiet space at home for the massage. Share your needs and boundaries during the initial conversation.'
  WHEN 'tr' THEN 'Rahat kıyafetler giyin ve masaj için evinizde sakin bir alan ayırın. İhtiyaçlarınızı ve sınırlarınızı ön görüşmede paylaşın.'
  ELSE answer END
WHERE faq_id = '44444444-4444-4444-4444-444444444444' AND locale IN ('de', 'en', 'tr');

UPDATE faqs_i18n SET answer = CASE locale
  WHEN 'de' THEN 'Bitte fragen Sie bei Ihrer Terminanfrage nach dem Preis und den Zahlungsmodalitäten.'
  WHEN 'en' THEN 'Please ask about the price and payment arrangements when you request an appointment.'
  WHEN 'tr' THEN 'Randevu talebinizi iletirken fiyatı ve ödeme koşullarını sorabilirsiniz.'
  ELSE answer END
WHERE faq_id = '77777777-7777-7777-7777-777777777777' AND locale IN ('de', 'en', 'tr');

UPDATE faqs_i18n SET answer = CASE locale
  WHEN 'de' THEN 'Wenn Sie einen Termin absagen oder verschieben müssen, geben Sie bitte möglichst früh und spätestens 24 Stunden vorher Bescheid.'
  WHEN 'en' THEN 'If you need to cancel or reschedule, please let us know as soon as possible and at least 24 hours before your appointment.'
  WHEN 'tr' THEN 'Randevunuzu iptal etmeniz veya ertelemeniz gerekirse lütfen en kısa sürede ve en geç 24 saat önceden haber verin.'
  ELSE answer END
WHERE faq_id = '88888888-8888-8888-8888-888888888888' AND locale IN ('de', 'en', 'tr');

UPDATE services_i18n
SET content = REPLACE(content, 'Da jede Seele wundervoll und einzigartig ist, braucht auch jeder Koerper unterschiedliche Zeiten fuer das Ankommen und die Entspannung. Bitte planen Sie mindestens zwei Stunden ein. Termin nach Vereinbarung.', 'Eine Sitzung dauert 120 Minuten. Anastasia König kommt für die Massage zu Ihnen nach Hause in Bonn und Umgebung. Bitte fragen Sie vorab einen Termin an.')
WHERE service_id = '90000000-0000-4000-8000-000000000001' AND locale = 'de'
  AND INSTR(content, 'Da jede Seele wundervoll und einzigartig ist, braucht auch jeder Koerper unterschiedliche Zeiten fuer das Ankommen und die Entspannung. Bitte planen Sie mindestens zwei Stunden ein. Termin nach Vereinbarung.') > 0;

UPDATE services_i18n
SET content = REPLACE(content, 'Since every soul is wonderful and unique, every body also needs different times for arriving and relaxing. Please allow at least two hours. By appointment.', 'A session lasts 120 minutes. Anastasia König visits you at home in Bonn and the surrounding area. Please request an appointment in advance.')
WHERE service_id = '90000000-0000-4000-8000-000000000001' AND locale = 'en'
  AND INSTR(content, 'Since every soul is wonderful and unique, every body also needs different times for arriving and relaxing. Please allow at least two hours. By appointment.') > 0;

UPDATE services_i18n
SET content = REPLACE(content, 'Her ruh essiz oldugu icin, her beden de varmak ve rahatlamak icin farkli zamanlara ihtiyac duyar. Lutfen en az iki saat ayirin. Randevu ile.', 'Seans 120 dakika sürer. Anastasia König Bonn ve çevresinde masaj için evinize gelir. Lütfen önceden randevu talep edin.')
WHERE service_id = '90000000-0000-4000-8000-000000000001' AND locale = 'tr'
  AND INSTR(content, 'Her ruh essiz oldugu icin, her beden de varmak ve rahatlamak icin farkli zamanlara ihtiyac duyar. Lutfen en az iki saat ayirin. Randevu ile.') > 0;

UPDATE site_settings
SET value = JSON_SET(value, '$.ui_contact_tagline', 'Schreiben Sie Anastasia König bei Fragen oder wenn Sie einen Hausbesuch in Bonn und Umgebung anfragen möchten.',
  '$.ui_contact_address_label', 'Einsatzgebiet', '$.ui_contact_meta_description', 'Schreiben Sie Anastasia König bei Fragen oder wenn Sie einen Hausbesuch in Bonn und Umgebung anfragen möchten.')
WHERE `key` = 'ui_contact' AND locale = 'de' AND JSON_VALID(value);
UPDATE site_settings
SET value = JSON_SET(value, '$.address', 'Bonn und Umgebung', '$.addressSecondary', '')
WHERE `key` = 'contact_info' AND locale = 'de' AND JSON_VALID(value);

UPDATE site_settings
SET value = JSON_SET(value, '$.ui_contact_tagline', 'Contact Anastasia König with questions or to request a home visit in Bonn and the surrounding area.',
  '$.ui_contact_address_label', 'Service area', '$.ui_contact_meta_description', 'Contact Anastasia König with questions or to request a home visit in Bonn and the surrounding area.')
WHERE `key` = 'ui_contact' AND locale = 'en' AND JSON_VALID(value);
UPDATE site_settings
SET value = JSON_SET(value, '$.address', 'Bonn and the surrounding area', '$.addressSecondary', '')
WHERE `key` = 'contact_info' AND locale = 'en' AND JSON_VALID(value);

UPDATE site_settings
SET value = JSON_SET(value, '$.ui_contact_tagline', 'Sorularınız veya Bonn ve çevresinde ev ziyareti talebiniz için Anastasia König ile iletişime geçin.',
  '$.ui_contact_address_label', 'Hizmet bölgesi', '$.ui_contact_meta_description', 'Sorularınız veya Bonn ve çevresinde ev ziyareti talebiniz için Anastasia König ile iletişime geçin.')
WHERE `key` = 'ui_contact' AND locale = 'tr' AND JSON_VALID(value);
UPDATE site_settings
SET value = JSON_SET(value, '$.address', 'Bonn ve çevresi', '$.addressSecondary', '')
WHERE `key` = 'contact_info' AND locale = 'tr' AND JSON_VALID(value);

UPDATE custom_pages_i18n
SET content = JSON_SET(content, '$.html', REPLACE(
  REPLACE(
  REPLACE(
  REPLACE(
  JSON_UNQUOTE(JSON_EXTRACT(content, '$.html')),
  'Angaben gemäß § 5 TMG', 'Angaben zum Angebot'),
  'Verantwortlich für den Inhalt nach § 55 Abs. 2 RStV', 'Verantwortlich für den Inhalt'),
  'Als Diensteanbieter sind wir gemäß § 7 Abs. 1 TMG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen.', 'Anastasia König ist für die eigenen Inhalte auf dieser Website nach den allgemeinen Gesetzen verantwortlich.'),
  'Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit: <a href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">https://ec.europa.eu/consumers/odr/</a>. ', '')),
  summary = REPLACE(summary, 'Angaben gemäß § 5 TMG', 'Angaben zum Angebot'),
  meta_description = REPLACE(meta_description, 'Angaben gemäß § 5 TMG', 'Angaben zum Angebot'),
  tags = REPLACE(tags, ',tmg,', ',')
WHERE page_id = '55550007-5555-4555-8555-555555550007' AND locale = 'de'
  AND JSON_VALID(content) AND JSON_TYPE(JSON_EXTRACT(content, '$.html')) = 'STRING';

COMMIT;
