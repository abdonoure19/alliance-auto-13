/**
 * Default texts for the FAQ, legal notice and privacy policy, used until the owner edits them in
 * site_settings (homepage.faq, pages.legal, pages.privacy). They describe how the site works and
 * never contain business data: no address, phone, e-mail or opening hours ({{name}} = business_name).
 * Imported only by those lazily loaded pages, so they stay out of the main bundle.
 */
import type { FaqItem, PageSection } from '@/types/database'

export const DEFAULT_FAQ: FaqItem[] = [
  {
    q_fr: 'Comment réserver un essai routier ?',
    a_fr: 'Sur la fiche du véhicule, touchez « Réserver un essai routier », choisissez un jour et un créneau (matin ou après-midi), puis laissez votre numéro. Un conseiller vous rappelle pour confirmer le rendez-vous.',
    q_ar: 'كيف أحجز تجربة قيادة؟',
    a_ar: 'من صفحة السيارة، اضغط على «حجز تجربة قيادة»، واختر اليوم والفترة (صباحًا أو مساءً)، ثم اترك رقم هاتفك. سيتصل بك أحد مستشارينا لتأكيد الموعد.',
  },
  {
    q_fr: 'Les prix affichés sont-ils négociables ?',
    a_fr: 'Chaque fiche l’indique clairement : « Prix ferme », « Prix négociable » ou « Prix sur demande ». Pour un prix sur demande, contactez-nous avec la référence du véhicule.',
    q_ar: 'هل الأسعار المعروضة قابلة للتفاوض؟',
    a_ar: 'تبيّن كل صفحة ذلك بوضوح: «سعر ثابت» أو «سعر قابل للتفاوض» أو «السعر عند الطلب». في حالة السعر عند الطلب، تواصل معنا مع ذكر مرجع السيارة.',
  },
  {
    q_fr: 'Que signifie « millions » sous le prix ?',
    a_fr: 'C’est l’usage courant en Algérie : le prix exprimé en millions de centimes. Par exemple, 7 850 000 DA correspondent à 785 millions.',
    q_ar: 'ماذا تعني «مليون» تحت السعر؟',
    a_ar: 'هي الطريقة المتداولة في الجزائر: السعر معبَّرًا عنه بملايين السنتيمات. مثلًا، 7 850 000 دج تعادل 785 مليون.',
  },
  {
    q_fr: 'Les véhicules affichés sont-ils vraiment disponibles ?',
    a_fr: 'Le statut de chaque véhicule est tenu à jour par l’équipe : « Disponible », « Réservé » ou « Vendu ». Pour un véhicule réservé, vous pouvez demander à être prévenu s’il redevient disponible.',
    q_ar: 'هل السيارات المعروضة متاحة فعلًا؟',
    a_ar: 'يحدّث فريقنا حالة كل سيارة باستمرار: «متاحة» أو «محجوزة» أو «مباعة». بالنسبة للسيارة المحجوزة، يمكنك طلب إشعارك إذا أصبحت متاحة من جديد.',
  },
  {
    q_fr: 'Comment vous contacter au sujet d’un véhicule précis ?',
    a_fr: 'Depuis la fiche du véhicule : le message WhatsApp est prérempli avec la marque, le modèle et la référence, ou utilisez le formulaire de demande d’information.',
    q_ar: 'كيف أتواصل معكم بخصوص سيارة معينة؟',
    a_ar: 'من صفحة السيارة: رسالة واتساب جاهزة تتضمن العلامة والطراز والمرجع، أو استعمل استمارة طلب المعلومات.',
  },
  {
    q_fr: 'Quels documents prévoir pour l’achat ?',
    a_fr: 'La liste exacte des pièces dépend du véhicule et du mode de paiement : votre conseiller vous la communique avant le rendez-vous de finalisation.',
    q_ar: 'ما الوثائق المطلوبة للشراء؟',
    a_ar: 'تختلف قائمة الوثائق حسب السيارة وطريقة الدفع، وسيبلغك بها مستشارك قبل موعد إتمام البيع.',
  },
]

export const DEFAULT_LEGAL: PageSection[] = [
  {
    title_fr: 'Éditeur du site',
    body_fr: 'Ce site est édité par {{name}}, showroom automobile (véhicules neufs et d’occasion). Les coordonnées de l’éditeur figurent sur la page Contact dès leur publication.',
    title_ar: 'ناشر الموقع',
    body_ar: 'ينشر هذا الموقع {{name}}، معرض سيارات (جديدة ومستعملة). تظهر معلومات الاتصال بالناشر في صفحة «اتصل بنا» فور نشرها.',
  },
  {
    title_fr: 'Prix et disponibilité',
    body_fr: 'Les prix sont exprimés en dinars algériens (DA). Ils sont indicatifs et s’entendent sous réserve de disponibilité du véhicule. Seul le document de vente signé au showroom engage les parties.',
    title_ar: 'الأسعار والتوفر',
    body_ar: 'الأسعار معروضة بالدينار الجزائري (دج)، وهي إرشادية ومرهونة بتوفر السيارة. لا يُلزم الطرفين إلا عقد البيع الموقَّع في المعرض.',
  },
  {
    title_fr: 'Caractéristiques des véhicules',
    body_fr: 'Les caractéristiques, équipements et kilométrages sont publiés de bonne foi. Faites-les confirmer par un conseiller avant tout engagement.',
    title_ar: 'مواصفات السيارات',
    body_ar: 'تُنشر المواصفات والتجهيزات وعدد الكيلومترات بحسن نية، ونوصي بتأكيدها مع أحد مستشارينا قبل أي التزام.',
  },
  {
    title_fr: 'Propriété intellectuelle',
    body_fr: 'Les photos, vidéos et textes du site appartiennent à {{name}}. Toute reproduction sans autorisation écrite est interdite.',
    title_ar: 'الملكية الفكرية',
    body_ar: 'الصور والفيديوهات والنصوص المنشورة في الموقع ملك لـ {{name}}، ويُمنع نسخها دون إذن كتابي.',
  },
  {
    title_fr: 'Données personnelles',
    body_fr: 'Le traitement des données transmises par les formulaires est décrit dans la politique de confidentialité, conformément à la loi n° 18-07 du 10 juin 2018.',
    title_ar: 'البيانات الشخصية',
    body_ar: 'تشرح سياسة الخصوصية كيفية معالجة البيانات المرسلة عبر الاستمارات، وفقًا للقانون رقم 18-07 المؤرخ في 10 يونيو 2018.',
  },
]

export const DEFAULT_PRIVACY: PageSection[] = [
  {
    title_fr: 'Responsable du traitement',
    body_fr: '{{name}} est responsable du traitement des données personnelles collectées sur ce site, dans le respect de la loi n° 18-07 du 10 juin 2018 relative à la protection des personnes physiques dans le traitement des données à caractère personnel.',
    title_ar: 'المسؤول عن المعالجة',
    body_ar: '{{name}} مسؤول عن معالجة البيانات الشخصية المجمعة عبر هذا الموقع، مع احترام القانون رقم 18-07 المؤرخ في 10 يونيو 2018 المتعلق بحماية الأشخاص الطبيعيين في مجال معالجة المعطيات ذات الطابع الشخصي.',
  },
  {
    title_fr: 'Données collectées',
    body_fr: 'Uniquement ce que vous saisissez dans un formulaire : nom, numéro de téléphone, wilaya (facultative), message, date et créneau souhaités pour un essai, véhicule concerné et langue du site. La source de votre visite (lien ou campagne) est associée à votre demande. La mesure d’audience est anonyme : pages vues et clics, rattachés à un identifiant de session aléatoire, sans nom ni numéro.',
    title_ar: 'البيانات المجمعة',
    body_ar: 'فقط ما تُدخله في الاستمارة: الاسم ورقم الهاتف والولاية (اختيارية) والرسالة والتاريخ والفترة المرغوبين لتجربة القيادة والسيارة المعنية ولغة الموقع، مع مصدر الزيارة (رابط أو حملة). أما قياس الزيارات فهو مجهول الهوية: صفحات مشاهدة ونقرات مرتبطة بمعرّف جلسة عشوائي، دون اسم أو رقم.',
  },
  {
    title_fr: 'Finalités et base légale',
    body_fr: 'Ces données servent à répondre à votre demande, organiser un essai ou une réservation et assurer le suivi commercial. Elles sont traitées sur la base de votre consentement, donné en cochant la case prévue. Elles ne sont ni vendues ni cédées.',
    title_ar: 'الأغراض والأساس القانوني',
    body_ar: 'تُستعمل هذه البيانات للرد على طلبك وتنظيم تجربة قيادة أو حجز ومتابعة الطلب تجاريًا، وتُعالج بناءً على موافقتك التي تعبّر عنها بتحديد الخانة المخصصة. لا تُباع ولا يُتنازل عنها لأي طرف.',
  },
  {
    title_fr: 'Destinataires et sécurité',
    body_fr: 'Seul le personnel habilité du showroom y accède, selon son rôle. Les échanges sont chiffrés et l’accès à l’administration est protégé.',
    title_ar: 'المستفيدون والأمان',
    body_ar: 'لا يطّلع عليها إلا موظفو المعرض المخوَّلون، كلٌّ حسب دوره. الاتصالات مشفّرة والدخول إلى لوحة الإدارة محمي.',
  },
  {
    title_fr: 'Durée de conservation',
    body_fr: 'Les données d’une demande sont conservées 24 mois après le dernier échange, puis anonymisées.',
    title_ar: 'مدة الحفظ',
    body_ar: 'تُحفظ بيانات الطلب مدة 24 شهرًا بعد آخر تواصل، ثم تُجعل مجهولة الهوية.',
  },
  {
    title_fr: 'Stockage sur votre appareil',
    body_fr: 'Vos favoris, les véhicules consultés et la langue choisie sont enregistrés uniquement dans votre navigateur. Aucun cookie publicitaire n’est utilisé.',
    title_ar: 'التخزين على جهازك',
    body_ar: 'تُحفظ مفضلاتك والسيارات التي شاهدتها واللغة المختارة في متصفحك فقط، ولا نستعمل أي ملفات تعريف ارتباط إعلانية.',
  },
  {
    title_fr: 'Vos droits',
    body_fr: 'Vous disposez d’un droit d’accès, de rectification, d’opposition et de suppression de vos données. Exercez-le via la page Contact. Vous pouvez également saisir l’Autorité nationale de protection des données à caractère personnel (ANPDP).',
    title_ar: 'حقوقك',
    body_ar: 'لك حق الاطلاع على بياناتك وتصحيحها والاعتراض على معالجتها وحذفها، عبر صفحة «اتصل بنا». كما يمكنك إخطار السلطة الوطنية لحماية المعطيات ذات الطابع الشخصي.',
  },
]
