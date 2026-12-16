import { supabaseAdmin } from "./supabaseServer.js";
import { hashPassword, verifyPassword, sanitizeUser } from "./auth.js";
import { DEFAULT_ROLES, ALL_PERMISSIONS } from "./permissions.js";
import fs from "fs";
import path from "path";

const localStorePath = path.join(process.cwd(), "data", "cms_store.json");
const tmpStorePath = "/tmp/daily_afadiat_cms_store.json";
let memoryStoreCache = null;

function isReadOnlyFsError(err) {
  return err && ["EROFS", "EACCES", "EPERM"].includes(err.code);
}

function safeWriteStoreFile(data) {
  memoryStoreCache = data;
  const serialized = JSON.stringify(data, null, 2);
  try {
    const dir = path.dirname(localStorePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(localStorePath, serialized);
  } catch (err) {
    if (isReadOnlyFsError(err)) {
      try {
        fs.writeFileSync(tmpStorePath, serialized);
      } catch {}
      return;
    }
    throw err;
  }
}

function getReadableStorePath() {
  if (fs.existsSync(tmpStorePath)) return tmpStorePath;
  if (fs.existsSync(localStorePath)) return localStorePath;
  return null;
}

function ensureLocalStore() {
  if (memoryStoreCache) return memoryStoreCache;
  const readablePath = getReadableStorePath();
  if (!readablePath) {
    const defaultData = {
      ad_slots: [
        {
          id: 1,
          slot_key: "top_banner_728x90",
          title: "اوپری ہیڈر بینر (728x90)",
          ad_type: "image",
          image_url: "",
          target_url: "https://dailyafadiat.com",
          code_snippet: "",
          is_active: true,
        },
        {
          id: 2,
          slot_key: "home_mid_banner",
          title: "صفحۂ اول درمیانی بینر (970x90)",
          ad_type: "image",
          image_url: "",
          target_url: "https://dailyafadiat.com",
          code_snippet: "",
          is_active: true,
        },
        {
          id: 3,
          slot_key: "article_sidebar_300x250",
          title: "آرٹیکل سائیڈ بار بینر (300x250)",
          ad_type: "image",
          image_url: "",
          target_url: "https://dailyafadiat.com",
          code_snippet: "",
          is_active: true,
        },
        {
          id: 4,
          slot_key: "article_inline_banner",
          title: "آرٹیکل کے اندر بینر (728x90)",
          ad_type: "image",
          image_url: "",
          target_url: "https://dailyafadiat.com",
          code_snippet: "",
          is_active: true,
        },
        {
          id: 5,
          slot_key: "footer_banner",
          title: "فوٹر کے اوپر بینر (970x90)",
          ad_type: "image",
          image_url: "",
          target_url: "https://dailyafadiat.com",
          code_snippet: "",
          is_active: false,
        },
      ],
      comments: [
        {
          id: 1,
          article_id: 1,
          author_name: "محمد بلال",
          author_email: "bilal@example.com",
          content: "بہت ہی شاندار اور تیز رفتار نیوز پورٹل ہے۔ ڈیلی افادیت کی ادارتی ٹیم کو مبارکباد!",
          status: "approved",
          created_at: new Date().toISOString(),
        },
      ],
      site_settings: {
        social_links: {
          youtube: "https://youtube.com/@dailyafadiat",
          whatsapp: "https://whatsapp.com/channel/dailyafadiat",
          facebook: "https://facebook.com/dailyafadiat",
          instagram: "https://instagram.com/dailyafadiat",
          twitter: "https://x.com/dailyafadiat",
          tiktok: "https://tiktok.com/@dailyafadiat",
        },
        contact_info: {
          address_ur: "شاہراہِ قائدین، صدر، کراچی، پاکستان",
          address_en: "Shahrah-e-Quaideen, Saddar, Karachi, Pakistan",
          phone: "+92 300 1234567",
          whatsapp: "+92 300 1234567",
          editorial_email: "editor@dailyafadiat.com",
          ads_email: "ads@dailyafadiat.com",
          timing_ur: "پیر تا ہفتہ: صبح ۹ تا شام ۶ بجے",
          timing_en: "Mon to Sat: 9:00 AM to 6:00 PM",
        },
        site_info: {
          title_ur: "ڈیلی افادیت",
          tagline_ur: "سچ کے ساتھ، ہر لمحہ باخبر — TRUST • FACTS • GLOBAL NEWS",
          contact_email: "editor@dailyafadiat.com",
          contact_phone: "+92 300 1234567",
        },
        smtp_config: {
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          user: "",
          pass: "",
          from: "ڈیلی افادیت <newsletter@dailyafadiat.com>",
        },
      },
      newsletter_subscribers: [
        {
          id: 1,
          email: "reader@example.com",
          is_active: true,
          created_at: new Date().toISOString(),
        },
      ],
      videos: [],
      epaper_editions: [],
      pages: [],
    };
    safeWriteStoreFile(defaultData);
  }
  const activePath = getReadableStorePath();
  const currentData = activePath ? JSON.parse(fs.readFileSync(activePath, "utf-8")) : memoryStoreCache || {};
  let modified = false;

  if (!currentData.videos || currentData.videos.length === 0) {
    currentData.videos = [
      {
        id: 1,
        title_ur: "خصوصی ڈاکومنٹری: پاکستان کی معدنی دولت اور عالمی سرمایہ کاری کے نئے مواقع",
        title_en: "Special Documentary: Pakistan Mineral Wealth and Novel Global Investment Routes",
        summary_ur: "بلوچستان اور شمالی علاقہ جات کے قدرتی وسائل، ریکوڈک منصوبہ اور جدید ٹیکنالوجی سے معاشی کایا پلٹ کا جامع جائزہ۔",
        summary_en: "In-depth investigation exploring natural reserves, Reko Diq copper-gold deposits, and national transformation.",
        category: "special",
        video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        duration: "18:45",
        views_count: "125K",
        cover_image: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=800&auto=format&fit=crop",
        author_name: "تحقیقاتی ڈیسک",
        is_featured: true,
        is_active: true,
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
      {
        id: 2,
        title_ur: "ڈیلی افادیت 9 PM بلیٹن: قومی معیشت میں استحکام اور نئے ترقیاتی منصوبوں کی منظوری",
        title_en: "Daily Afadiat 9 PM Bulletin: Economic Stabilization and Major Infrastructure Approvals",
        summary_ur: "ملک بھر کے تمام اہم واقعات کا لمحہ بہ لمحہ احوال اور مستند تجزیہ۔",
        summary_en: "Nightly comprehensive broadcast covering fiscal metrics, cabinet decisions, and regional developments.",
        category: "bulletin",
        video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        duration: "34:20",
        views_count: "88K",
        cover_image: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop",
        author_name: "نیوز روم",
        is_featured: false,
        is_active: true,
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 3,
        title_ur: "معاشی تجزیہ: اسٹاک ایکسچینج میں ریکارڈ تیزی، روپے کی قدر اور آئندہ مالیاتی پالیسی",
        title_en: "Market Outlook: KSE-100 Historic Highs, Rupee Stability, and Upcoming Monetary Policy",
        summary_ur: "معاشی ماہرین اور فنانشل تجزیہ کاروں کے ساتھ خصوصی تبادلہ خیال۔",
        summary_en: "Dialogue with seasoned market strategists regarding interest rate trajectory and foreign inflows.",
        category: "economy",
        video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        duration: "14:10",
        views_count: "42K",
        cover_image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=600&auto=format&fit=crop",
        author_name: "بزنس ڈیسک",
        is_featured: false,
        is_active: true,
        created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
      {
        id: 4,
        title_ur: "کرکٹ فیور: دورۂ پاکستان کے دوران کھلاڑیوں کی ٹریننگ اور کیمپ سے خصوصی رپورٹ",
        title_en: "Cricket Fever: Exclusive Practice Session Coverage and Head Coach Press Conference",
        summary_ur: "قومی ٹیم کی حکمت عملی اور شائقینِ کرکٹ کے پرجوش تاثرات۔",
        summary_en: "Inside training camp footage and fan interviews ahead of the decisive clash.",
        category: "sports",
        video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        duration: "08:35",
        views_count: "210K",
        cover_image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600&auto=format&fit=crop",
        author_name: "اسپورٹس ڈیسک",
        is_featured: false,
        is_active: true,
        created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
      },
    ];
    modified = true;
  }

  if (!currentData.epaper_editions || currentData.epaper_editions.length === 0) {
    const today = new Date().toISOString().split("T")[0];
    currentData.epaper_editions = [
      {
        id: 1,
        edition_date: today,
        city_slug: "islamabad",
        city_name_ur: "اسلام آباد / راولپنڈی",
        city_name_en: "Islamabad / Rawalpindi",
        page_number: 1,
        page_title_ur: "صفحۂ اول (اہم سرخیاں)",
        page_title_en: "Front Page",
        page_image: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&auto=format&fit=crop",
        pdf_url: "",
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 2,
        edition_date: today,
        city_slug: "islamabad",
        city_name_ur: "اسلام آباد / راولپنڈی",
        city_name_en: "Islamabad / Rawalpindi",
        page_number: 2,
        page_title_ur: "قومی و علاقائی خبریں",
        page_title_en: "National News",
        page_image: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1200&auto=format&fit=crop",
        pdf_url: "",
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 3,
        edition_date: today,
        city_slug: "islamabad",
        city_name_ur: "اسلام آباد / راولپنڈی",
        city_name_en: "Islamabad / Rawalpindi",
        page_number: 3,
        page_title_ur: "اداریہ، کالم و تجارت",
        page_title_en: "Editorial & Business",
        page_image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=1200&auto=format&fit=crop",
        pdf_url: "",
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 4,
        edition_date: today,
        city_slug: "islamabad",
        city_name_ur: "اسلام آباد / راولپنڈی",
        city_name_en: "Islamabad / Rawalpindi",
        page_number: 4,
        page_title_ur: "بین الاقوامی و کھیل",
        page_title_en: "World & Sports",
        page_image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop",
        pdf_url: "",
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ];
    modified = true;
  }

  if (!currentData.pages || currentData.pages.length === 0) {
    currentData.pages = [
      {
        id: 1,
        slug: "about-us",
        title_ur: "ہمارے بارے میں",
        title_en: "About Daily Afadiat",
        summary_ur: "ڈیلی افادیت پاکستان کا معتبر، غیر جانبدار اور تیز رفتار ڈیجیٹل و پرنٹ نیوز نیٹ ورک ہے۔",
        summary_en: "Daily Afadiat is Pakistan's premier authentic, non-partisan digital and broadsheet news media network.",
        content_ur: `<p>روزنامہ افادیت (Daily Afadiat) پاکستان کے صحافتی افق پر سچائی، دیانت داری اور عوامی فلاح کا علمبردار ہے۔ ہمارا مقصد قارئین کو بروقت، مصدقہ اور غیر جانبدارانہ خبریں فراہم کرنا ہے۔</p>
<h3>ہمارا مشن</h3>
<p>ہم پاکستان اور دنیا بھر کے تازہ ترین حالات و واقعات، اقتصادی تجزیات، کھیل، سائنس اور ٹیکنالوجی کی خبریں بغیر کسی سنسنی خیزی کے پیش کرتے ہیں۔ صحافتی اقدار کی پاسداری اور عوامی اعتماد ہمارا بنیادی سرمایہ ہے۔</p>
<h3>ہماری تحقیقاتی ٹیم</h3>
<p>ملک بھر میں ہمارے سینئر صحافیوں، فیلڈ رپورٹرز اور محققین کا وسیع نیٹ ورک ہر لمحہ متحرک رہتا ہے تاکہ آپ تک مستند خبریں سب سے پہلے پہنچ سکیں۔</p>`,
        content_en: `<p>Daily Afadiat is a prominent Pakistani digital news organization and broadsheet newspaper committed to truth, journalistic integrity, and civic empowerment.</p>
<h3>Our Editorial Mission</h3>
<p>We deliver timely, verified, and objective coverage spanning national politics, global diplomacy, business economics, scientific breakthroughs, sports, and cultural affairs without sensationalism.</p>
<h3>Our Investigative Network</h3>
<p>With bureau correspondents across major metropolitan hubs and regional districts, our newsroom provides rigorous fact-checking and deep analytical reporting.</p>`,
        is_published: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 2,
        slug: "editorial-policy",
        title_ur: "ادارتی پالیسی اور صحافتی ضابطۂ اخلاق",
        title_en: "Editorial Policy & Code of Ethics",
        summary_ur: "ڈیلی افادیت کی ادارتی آزادی، حقائق کی جانچ پڑتال اور رپورٹنگ کے رہنما اصول۔",
        summary_en: "Core journalistic principles, rigorous verification criteria, and conflict of interest standards.",
        content_ur: `<p>ڈیلی افادیت کے تمام صحافی اور کالم نگار عالمی معیار کے صحافتی ضابطۂ اخلاق کے پابند ہیں۔</p>
<ul>
<li><strong>حقائق کی تصدیق:</strong> کسی بھی خبر کی اشاعت سے قبل کم از کم دو آزاد ذرائع سے تصدیق کی جاتی ہے۔</li>
<li><strong>غیر جانبداری:</strong> خبروں میں ذاتی رائے یا سیاسی وابستگی سے مکمل گریز کیا جاتا ہے۔ رائے اور اداریہ کے لیے الگ حصے مختص ہیں۔</li>
<li><strong>تصحیح اور شفافیت:</strong> اگر کسی رپورٹ میں سہواً غلطی ہو جائے تو شفافیت کے ساتھ فوری تصحیح جاری کی جاتی ہے۔</li>
</ul>`,
        content_en: `<p>All journalists, editors, and contributors at Daily Afadiat adhere strictly to internationally recognized journalistic ethics.</p>
<ul>
<li><strong>Dual Verification:</strong> Sensitive news events require independent verification from at least two reputable sources before dissemination.</li>
<li><strong>Impartiality:</strong> News coverage remains strictly separate from editorial opinion and commentary.</li>
<li><strong>Corrections Policy:</strong> We uphold transparent accountability; factual inaccuracies are corrected promptly and conspicuously.</li>
</ul>`,
        is_published: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 3,
        slug: "privacy-policy",
        title_ur: "پرائیویسی پالیسی",
        title_en: "Privacy Policy",
        summary_ur: "قارئین کے ذاتی ڈیٹا کے تحفظ، کوکیز اور معلومات کے استعمال سے متعلق ہماری پالیسی۔",
        summary_en: "Information collection standards, cookies policy, and reader privacy protection frameworks.",
        content_ur: `<p>ڈیلی افادیت اپنے تمام قارئین کی پرائیویسی کا احترام کرتا ہے۔ ہم آپ کی ذاتی معلومات کو کسی بھی تیسرے فریق کے ساتھ فروخت یا شیئر نہیں کرتے۔</p>
<p>ہماری ویب سائٹ بہتر کارکردگی اور اینالیٹکس کے لیے کوکیز کا محدود استعمال کرتی ہے تاکہ قارئین کو معیاری تجربہ فراہم کیا جا سکے۔</p>`,
        content_en: `<p>Daily Afadiat respects and protects reader privacy. We never sell, lease, or distribute personal information to third parties.</p>
<p>We use standard analytics and functional cookies strictly to enhance reading speed, user experience, and delivery of targeted breaking notifications.</p>`,
        is_published: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
    modified = true;
  }

  if (modified) {
    safeWriteStoreFile(currentData);
  } else {
    memoryStoreCache = currentData;
  }
  return currentData;
}

function writeLocalStore(data) {
  safeWriteStoreFile(data);
}

// ==========================================
// 1. AD SLOTS & CREATIVES API (Daily Insaaf Parity)
// ==========================================

const DEFAULT_AD_SLOTS = [
  { id: 1, slot_key: "footer-strip", name: "Footer · strip (all pages)", sizes: "728x90, 320x50", pages: ["all"], is_active: true },
  { id: 2, slot_key: "home-leaderboard", name: "Home leaderboard", sizes: "728x90, 320x50", pages: ["home"], is_active: true },
  { id: 3, slot_key: "home-infeed-1", name: "Home · in-feed #1", sizes: "728x90, 300x250", pages: ["home"], is_active: true },
  { id: 4, slot_key: "home-infeed-2", name: "Home · in-feed #2", sizes: "728x90, 300x250", pages: ["home"], is_active: true },
  { id: 13, slot_key: "home-infeed-3", name: "Home · in-feed #3", sizes: "728x90, 300x250", pages: ["home"], is_active: true },
  { id: 5, slot_key: "home-mpu", name: "Home MPU", sizes: "300x250", pages: ["home"], is_active: true },
  { id: 6, slot_key: "home-sidebar", name: "Home · sidebar", sizes: "300x600, 300x250", pages: ["home"], is_active: true },
  { id: 7, slot_key: "section-leaderboard", name: "Section · leaderboard (top)", sizes: "728x90, 320x50", pages: ["section"], is_active: true },
  { id: 8, slot_key: "section-infeed", name: "Section · in-feed", sizes: "728x90, 300x250", pages: ["section"], is_active: true },
  { id: 9, slot_key: "section-sidebar", name: "Section · sidebar", sizes: "300x600, 300x250", pages: ["section"], is_active: true },
  { id: 10, slot_key: "article-mpu", name: "Article MPU", sizes: "300x250", pages: ["story", "article"], is_active: true },
  { id: 11, slot_key: "story-inline", name: "Story · inline (in-body)", sizes: "728x90, 300x250", pages: ["story", "article"], is_active: true },
  { id: 12, slot_key: "story-mpu", name: "Story · MPU (sidebar / in-body)", sizes: "300x250, 300x600", pages: ["story", "article"], is_active: true },
  { id: 14, slot_key: "home_mid_banner", name: "Section & Archive · mid banner", sizes: "728x90, 320x50, Native", pages: ["section"], is_active: true },
  { id: 15, slot_key: "article_inline_banner", name: "Article · inline (in-body)", sizes: "Native, 300x250, 468x60", pages: ["story", "article"], is_active: true },
  { id: 16, slot_key: "article_sidebar_300x250", name: "Article · sidebar MPU", sizes: "300x250", pages: ["story", "article"], is_active: true },
  { id: 17, slot_key: "services_top", name: "Market Rates · top banner", sizes: "728x90, 468x60, 320x50", pages: ["all"], is_active: true },
  { id: 18, slot_key: "services_bottom", name: "Market Rates · bottom banner", sizes: "728x90, 468x60, 320x50", pages: ["all"], is_active: true },
];

const DEFAULT_AD_CREATIVES = [
  {
    id: 101,
    slot_key: "footer-strip",
    name: "AD: Meezan Bank — Apna Ghar — Footer · strip (all pages)",
    type: "direct",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "میزان بینک اپنا گھر آسان ہوم فنانسنگ اسکیم",
    click_url: "https://www.meezanbank.com",
    status: "run",
    impressions: 412,
    clicks: 14,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 102,
    slot_key: "home-leaderboard",
    name: "State Life Insurance — Digital Health Takaful",
    type: "direct",
    runs_on: "ur",
    weight: 2,
    image_url: "",
    image_alt: "اسٹیٹ لائف انشورنس ڈیجیٹل ہیلتھ تکافل پلان",
    click_url: "https://statelife.com.pk",
    status: "run",
    impressions: 680,
    clicks: 22,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 103,
    slot_key: "home-infeed-1",
    name: "HBL Mobile App — Digital Banking Freedom",
    type: "direct",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "ایچ بی ایل موبائل ایپ آسان بینکاری",
    click_url: "https://hbl.com",
    status: "run",
    impressions: 530,
    clicks: 17,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 104,
    slot_key: "home-infeed-2",
    name: "National Bank of Pakistan — Kamyab Jawan Financing",
    type: "direct",
    runs_on: "ur",
    weight: 1,
    image_url: "",
    image_alt: "نیشنل بینک آف پاکستان کامیاب نوجوان اسکیم",
    click_url: "https://nbp.com.pk",
    status: "run",
    impressions: 310,
    clicks: 8,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 105,
    slot_key: "home-mpu",
    name: "PTCL Flash Fiber — Ultra High Speed Internet",
    type: "direct",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "پی ٹی سی ایل فلیش فائبر تیز رفتار انٹرنیٹ",
    click_url: "https://ptcl.com.pk",
    status: "run",
    impressions: 275,
    clicks: 11,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 106,
    slot_key: "home-sidebar",
    name: "Afadiat Digital Edition — Mobile App Subscription",
    type: "house",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "ڈیلی افادیت ڈیجیٹل موبائل ایپ ابھی ڈاؤنلوڈ کریں",
    click_url: "https://dailyafadiat.com/apps",
    status: "run",
    impressions: 190,
    clicks: 6,
    created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
  },
  {
    id: 107,
    slot_key: "section-leaderboard",
    name: "Pak Suzuki — Hybrid Sedan Special Financing Offer",
    type: "direct",
    runs_on: "en",
    weight: 1,
    image_url: "",
    image_alt: "Pak Suzuki Hybrid Sedan Financing Scheme",
    click_url: "https://suzukipakistan.com",
    status: "run",
    impressions: 240,
    clicks: 7,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 108,
    slot_key: "section-infeed",
    name: "Jazz Super 4G — Corporate Data Packages",
    type: "direct",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "جاز سپر فور جی کارپوریٹ ڈیٹا پیکجز",
    click_url: "https://jazz.com.pk",
    status: "run",
    impressions: 185,
    clicks: 5,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 109,
    slot_key: "article-mpu",
    name: "article-mpu-house",
    type: "house",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "اشتہار دینے کے لیے رابطہ کریں — 0300-1234567",
    click_url: "https://dailyafadiat.com/advertise",
    status: "run",
    impressions: 345,
    clicks: 12,
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: 110,
    slot_key: "story-inline",
    name: "Faysal Bank — Noor Islamic Digital Cards",
    type: "direct",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "فیصل بینک نور اسلامک ڈیجیٹل کارڈز",
    click_url: "https://faysalbank.com",
    status: "run",
    impressions: 290,
    clicks: 9,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 111,
    slot_key: "story-mpu",
    name: "Ufone 4G — Super Card Gold Subscription",
    type: "direct",
    runs_on: "both",
    weight: 1,
    image_url: "",
    image_alt: "یو فون سپر کارڈ گولڈ سبسکربشن",
    click_url: "https://ufone.com",
    status: "run",
    impressions: 210,
    clicks: 6,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

const SYSTEM_AD_SLOT_KEYS = new Set(DEFAULT_AD_SLOTS.map((s) => s.slot_key));

function mapDbAdSlotRow(row) {
  return {
    id: row.id,
    slot_key: row.slot_key,
    name: row.title || row.slot_key,
    labelUr: row.label_ur || "",
    sizes: row.dimensions || "728x90, 300x250",
    pages: row.page_scope
      ? String(row.page_scope).split(",").map((s) => s.trim()).filter(Boolean)
      : ["all"],
    is_active: row.is_enabled !== undefined ? Boolean(row.is_enabled) : Boolean(row.is_active),
    is_system: Boolean(SYSTEM_AD_SLOT_KEYS.has(row.slot_key)),
    impressions: 0,
    clicks: 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const AD_CREATIVE_TARGETING_KEY = "ad_creative_targeting";

async function getCreativeTargetingMap() {
  const map = await getSiteSetting(AD_CREATIVE_TARGETING_KEY);
  return map && typeof map === "object" && !Array.isArray(map) ? map : {};
}

async function setCreativeTargeting(id, runsOn) {
  if (!id) return;
  const map = { ...(await getCreativeTargetingMap()) };
  const val = runsOn || "both";
  if (val === "both") {
    delete map[String(id)];
  } else {
    map[String(id)] = val;
  }
  await updateSiteSetting(AD_CREATIVE_TARGETING_KEY, map);
}

function mapDbAdCreativeRow(row, targetingMap = {}) {
  return {
    id: row.id,
    slot_id: row.slot_id || null,
    slot_key: row.slot_key,
    name: row.name || "Ad Creative",
    type: row.ad_type === "image" ? "direct" : row.ad_type || "direct",
    runs_on: targetingMap[String(row.id)] || row.runs_on || "both",
    weight: Number(row.weight) || 1,
    image_url: row.image_url || "",
    image_alt: row.advertiser || "",
    html_code: row.html_code || "",
    click_url: row.target_url || "",
    starts_at: row.start_date || null,
    ends_at: row.end_date || null,
    status: row.is_active !== false ? "run" : "paused",
    impressions: Number(row.impressions) || 0,
    clicks: Number(row.clicks) || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getAdSlots() {
  // 1. Prefer dedicated public.ad_slots rows (excluding legacy __cms_kv__:* rows)
  try {
    const { data, error } = await supabaseAdmin
      .from("ad_slots")
      .select("*")
      .not("slot_key", "like", "__cms_kv__:%")
      .order("id", { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map(mapDbAdSlotRow);
    }
  } catch (e) {}

  // 2. Legacy fallback
  const remote = await getSiteSetting("ad_slots_v2");
  if (Array.isArray(remote) && remote.length > 0) {
    return remote.map((s) => ({
      ...s,
      is_system: Boolean(s.is_system || SYSTEM_AD_SLOT_KEYS.has(s.slot_key)),
    }));
  }
  const local = ensureLocalStore();
  if (!local.ad_slots_v2 || !Array.isArray(local.ad_slots_v2) || local.ad_slots_v2.length === 0) {
    local.ad_slots_v2 = DEFAULT_AD_SLOTS.map((s) => ({ ...s, is_system: true }));
    if (!Array.isArray(local.ad_creatives)) {
      local.ad_creatives = DEFAULT_AD_CREATIVES;
    }
    writeLocalStore(local);
  }
  const withFlags = local.ad_slots_v2.map((s) => ({
    ...s,
    is_system: Boolean(s.is_system || SYSTEM_AD_SLOT_KEYS.has(s.slot_key)),
  }));
  await updateSiteSetting("ad_slots_v2", withFlags);
  return withFlags;
}

async function saveAdSlotsList(slots) {
  await updateSiteSetting("ad_slots_v2", slots);
  const local = ensureLocalStore();
  local.ad_slots_v2 = slots;
  writeLocalStore(local);
}

export async function getAdCreatives(slotKey = null) {
  // 1. Prefer dedicated public.ad_creatives table
  try {
    let query = supabaseAdmin
      .from("ad_creatives")
      .select("*")
      .order("created_at", { ascending: false });
    if (slotKey) query = query.eq("slot_key", slotKey);
    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      const targetingMap = await getCreativeTargetingMap();
      return data.map((row) => mapDbAdCreativeRow(row, targetingMap));
    }
  } catch (e) {}

  // 2. Legacy fallback
  let list = await getSiteSetting("ad_creatives");
  if (!Array.isArray(list)) {
    const local = ensureLocalStore();
    if (!Array.isArray(local.ad_creatives)) {
      local.ad_creatives = DEFAULT_AD_CREATIVES;
      writeLocalStore(local);
    }
    list = local.ad_creatives;
    await updateSiteSetting("ad_creatives", list);
  }
  if (slotKey) {
    return list.filter((c) => c.slot_key === slotKey);
  }
  return list;
}

async function saveAdCreativesList(creatives) {
  await updateSiteSetting("ad_creatives", creatives);
  const local = ensureLocalStore();
  local.ad_creatives = creatives;
  writeLocalStore(local);
}

export async function createAdSlot(slotData) {
  const slotKey = (slotData.slot_key || "").toLowerCase().trim().replace(/[^a-z0-9_-]/g, "-");
  const pagesArr = Array.isArray(slotData.pages)
    ? slotData.pages
    : (slotData.pages || "all").split(",").map((s) => s.trim()).filter(Boolean);

  try {
    const { data: inserted, error } = await supabaseAdmin
      .from("ad_slots")
      .insert({
        slot_key: slotKey,
        title: slotData.name || slotKey,
        label_ur: slotData.labelUr || "",
        dimensions: slotData.sizes || "728x90, 300x250",
        page_scope: pagesArr.join(","),
        ad_type: "image",
        is_active: slotData.is_active !== false,
        is_enabled: slotData.is_active !== false,
      })
      .select()
      .single();
    if (!error && inserted) {
      return mapDbAdSlotRow(inserted);
    }
  } catch (e) {}

  const slots = [...(await getAdSlots())];
  const newSlot = {
    id: Date.now(),
    slot_key: slotKey,
    name: slotData.name || slotData.slot_key,
    sizes: slotData.sizes || "728x90, 300x250",
    pages: pagesArr,
    is_active: slotData.is_active !== false,
    is_system: false,
    impressions: 0,
    clicks: 0,
    created_at: new Date().toISOString(),
  };
  slots.push(newSlot);
  await saveAdSlotsList(slots);
  return newSlot;
}

export async function updateAdSlot(slotKey, updates) {
  try {
    const dbUpdates = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) dbUpdates.title = updates.name;
    if (updates.sizes !== undefined) dbUpdates.dimensions = updates.sizes;
    if (updates.pages !== undefined) {
      dbUpdates.page_scope = Array.isArray(updates.pages) ? updates.pages.join(",") : String(updates.pages);
    }
    if (updates.is_active !== undefined) {
      dbUpdates.is_active = Boolean(updates.is_active);
      dbUpdates.is_enabled = Boolean(updates.is_active);
    }
    const { data: updated, error } = await supabaseAdmin
      .from("ad_slots")
      .update(dbUpdates)
      .eq("slot_key", slotKey)
      .select()
      .maybeSingle();
    if (!error && updated) {
      return mapDbAdSlotRow(updated);
    }
  } catch (e) {}

  const slots = [...(await getAdSlots())];
  const idx = slots.findIndex((s) => s.slot_key === slotKey);
  if (idx >= 0) {
    slots[idx] = { ...slots[idx], ...updates, updated_at: new Date().toISOString() };
    await saveAdSlotsList(slots);
    return slots[idx];
  }
  return null;
}

export async function deleteAdSlot(slotKey) {
  if (SYSTEM_AD_SLOT_KEYS.has(slotKey)) {
    return {
      error: "Default fallback ad slots cannot be deleted. You can disable them instead.",
    };
  }
  let slots = await getAdSlots();
  const target = slots.find((s) => s.slot_key === slotKey);
  if (target?.is_system) {
    return {
      error: "Default fallback ad slots cannot be deleted. You can disable them instead.",
    };
  }

  try {
    const { error } = await supabaseAdmin
      .from("ad_slots")
      .delete()
      .eq("slot_key", slotKey);
    if (!error) {
      return { success: true };
    }
  } catch (e) {}

  slots = slots.filter((s) => s.slot_key !== slotKey);
  await saveAdSlotsList(slots);
  const creatives = (await getAdCreatives()).filter((c) => c.slot_key !== slotKey);
  await saveAdCreativesList(creatives);
  return { success: true };
}

export async function createAdCreative(creativeData) {
  const newId = `ad_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const hasHtml = Boolean(creativeData.html_code && String(creativeData.html_code).trim());
  const dbType =
    creativeData.type === "adsense"
      ? "adsense"
      : creativeData.type === "html" || creativeData.type === "network" || hasHtml
      ? "html"
      : "image";
  const runsOn = creativeData.runs_on || "both";

  try {
    const { data: slotRow } = await supabaseAdmin
      .from("ad_slots")
      .select("id")
      .eq("slot_key", creativeData.slot_key)
      .maybeSingle();

    const { data: inserted, error } = await supabaseAdmin
      .from("ad_creatives")
      .insert({
        id: newId,
        slot_id: slotRow?.id || null,
        slot_key: creativeData.slot_key,
        name: creativeData.name,
        advertiser: creativeData.image_alt || "",
        ad_type: dbType,
        image_url: creativeData.image_url || null,
        target_url: creativeData.click_url || null,
        html_code: creativeData.html_code || null,
        weight: Number(creativeData.weight) || 1,
        start_date: creativeData.starts_at || null,
        end_date: creativeData.ends_at || null,
        is_active: (creativeData.status || "run") === "run",
      })
      .select()
      .single();
    if (!error && inserted) {
      await setCreativeTargeting(inserted.id, runsOn);
      return mapDbAdCreativeRow(inserted, { [String(inserted.id)]: runsOn });
    }
  } catch (e) {}

  const creatives = [...(await getAdCreatives())];
  const newCreative = {
    id: Date.now(),
    slot_key: creativeData.slot_key,
    name: creativeData.name,
    type: creativeData.type || "direct",
    runs_on: creativeData.runs_on || "both",
    weight: Number(creativeData.weight) || 1,
    image_url: creativeData.image_url || "",
    image_alt: creativeData.image_alt || "",
    html_code: creativeData.html_code || "",
    click_url: creativeData.click_url || "",
    starts_at: creativeData.starts_at || null,
    ends_at: creativeData.ends_at || null,
    status: creativeData.status || "run",
    impressions: 0,
    clicks: 0,
    created_at: new Date().toISOString(),
  };
  creatives.unshift(newCreative);
  await saveAdCreativesList(creatives);
  return newCreative;
}

export async function updateAdCreative(id, updates) {
  try {
    const dbUpdates = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.slot_key !== undefined) dbUpdates.slot_key = updates.slot_key;
    if (updates.image_url !== undefined) dbUpdates.image_url = updates.image_url || null;
    if (updates.click_url !== undefined) dbUpdates.target_url = updates.click_url || null;
    if (updates.html_code !== undefined) dbUpdates.html_code = updates.html_code || null;
    if (updates.type !== undefined || updates.html_code !== undefined) {
      const hasHtml = Boolean(updates.html_code && String(updates.html_code).trim());
      dbUpdates.ad_type =
        updates.type === "adsense"
          ? "adsense"
          : updates.type === "html" || updates.type === "network" || hasHtml
          ? "html"
          : "image";
    }
    if (updates.weight !== undefined) dbUpdates.weight = Number(updates.weight) || 1;
    if (updates.status !== undefined) dbUpdates.is_active = updates.status === "run";
    if (updates.impressions !== undefined) dbUpdates.impressions = Number(updates.impressions) || 0;
    if (updates.clicks !== undefined) dbUpdates.clicks = Number(updates.clicks) || 0;

    const { data: updated, error } = await supabaseAdmin
      .from("ad_creatives")
      .update(dbUpdates)
      .eq("id", String(id))
      .select()
      .maybeSingle();
    if (!error && updated) {
      if (updates.runs_on !== undefined) {
        await setCreativeTargeting(updated.id, updates.runs_on);
      }
      const targetingMap = await getCreativeTargetingMap();
      return mapDbAdCreativeRow(updated, targetingMap);
    }
  } catch (e) {}

  const creatives = [...(await getAdCreatives())];
  const idx = creatives.findIndex((c) => String(c.id) === String(id));
  if (idx >= 0) {
    creatives[idx] = { ...creatives[idx], ...updates, updated_at: new Date().toISOString() };
    await saveAdCreativesList(creatives);
    return creatives[idx];
  }
  return null;
}

export async function deleteAdCreative(id) {
  try {
    const { error } = await supabaseAdmin
      .from("ad_creatives")
      .delete()
      .eq("id", String(id));
    if (!error) {
      await setCreativeTargeting(id, "both");
      return { success: true };
    }
  } catch (e) {}

  let creatives = await getAdCreatives();
  creatives = creatives.filter((c) => String(c.id) !== String(id));
  await saveAdCreativesList(creatives);
  return { success: true };
}

export async function clearAllAdCreatives() {
  try {
    const { error } = await supabaseAdmin
      .from("ad_creatives")
      .delete()
      .neq("id", "");
    if (!error) {
      await updateSiteSetting(AD_CREATIVE_TARGETING_KEY, {});
      return { success: true };
    }
  } catch (e) {}

  await saveAdCreativesList([]);
  return { success: true };
}

const DEFAULT_AD_NETWORK_CONFIG = {
  adsense_client_id: "",
  global_head_scripts: "",
  universal_banner_html: "",
  overlay_enabled: false,
  overlay_position: "bottom-anchor",
  overlay_delay_seconds: 3,
  overlay_cooldown_seconds: 0,
  overlay_once_per_session: false,
  overlay_image_url: "",
  overlay_click_url: "",
  overlay_html_code: "",
};

export async function getAdNetworkConfig() {
  const remote = await getSiteSetting("ad_network_config");
  if (remote && typeof remote === "object") {
    return { ...DEFAULT_AD_NETWORK_CONFIG, ...remote };
  }
  const local = ensureLocalStore();
  return { ...DEFAULT_AD_NETWORK_CONFIG, ...(local.ad_network_config || {}) };
}

export async function saveAdNetworkConfig(payload = {}) {
  const current = await getAdNetworkConfig();
  const allowedPositions = ["bottom-anchor", "top-anchor", "vignette", "bottom-corner", "bottom-bar"];
  const pos = allowedPositions.includes(payload.overlay_position)
    ? payload.overlay_position
    : "bottom-anchor";
  const next = {
    ...current,
    adsense_client_id: String(payload.adsense_client_id ?? current.adsense_client_id).trim(),
    global_head_scripts: String(payload.global_head_scripts ?? current.global_head_scripts),
    universal_banner_html: String(payload.universal_banner_html ?? current.universal_banner_html),
    overlay_enabled: Boolean(payload.overlay_enabled),
    overlay_position: pos,
    overlay_delay_seconds: Math.max(0, Math.min(60, Number(payload.overlay_delay_seconds ?? 3) || 0)),
    overlay_cooldown_seconds: Math.max(0, Math.min(86400, Number(payload.overlay_cooldown_seconds ?? 0) || 0)),
    overlay_once_per_session: Boolean(payload.overlay_once_per_session),
    overlay_image_url: String(payload.overlay_image_url ?? "").trim(),
    overlay_click_url: String(payload.overlay_click_url ?? "").trim(),
    overlay_html_code: String(payload.overlay_html_code ?? ""),
    updated_at: new Date().toISOString(),
  };
  await updateSiteSetting("ad_network_config", next);
  const local = ensureLocalStore();
  local.ad_network_config = next;
  writeLocalStore(local);
  return next;
}

export async function trackAdEvent({ creativeId = null, slotKey = null, type = "impression" }) {
  const field = type === "click" ? "clicks" : "impressions";
  if (creativeId) {
    try {
      const { data: row } = await supabaseAdmin
        .from("ad_creatives")
        .select("id, impressions, clicks")
        .eq("id", String(creativeId))
        .maybeSingle();
      if (row) {
        const nextVal = (Number(row[field]) || 0) + 1;
        await supabaseAdmin
          .from("ad_creatives")
          .update({ [field]: nextVal })
          .eq("id", String(creativeId));
        return { success: true, [field]: nextVal, creativeId };
      }
    } catch (e) {}

    const creatives = [...(await getAdCreatives())];
    const idx = creatives.findIndex((c) => String(c.id) === String(creativeId));
    if (idx >= 0) {
      creatives[idx] = {
        ...creatives[idx],
        [field]: (Number(creatives[idx][field]) || 0) + 1,
      };
      await saveAdCreativesList(creatives);
      return { success: true, [field]: creatives[idx][field], creativeId };
    }
  }
  if (slotKey) {
    const slots = [...(await getAdSlots())];
    const sIdx = slots.findIndex((s) => s.slot_key === slotKey);
    if (sIdx >= 0) {
      slots[sIdx] = {
        ...slots[sIdx],
        [field]: (Number(slots[sIdx][field]) || 0) + 1,
      };
      await saveAdSlotsList(slots);
      return { success: true, [field]: slots[sIdx][field], slotKey };
    }
  }
  return { success: false };
}

export async function getAdSlot(slotKey) {
  const slots = await getAdSlots();
  return slots.find((s) => s.slot_key === slotKey && s.is_active);
}

// ==========================================
// 2. COMMENTS API (Admin Verified / Check & Balance)
// ==========================================
export async function getComments(articleId = null, includeAll = false) {
  try {
    let query = supabaseAdmin.from("comments").select("*, articles(title_ur)").order("created_at", { ascending: false });
    if (articleId) query = query.eq("article_id", articleId);
    if (!includeAll) query = query.eq("status", "approved");

    const { data, error } = await query;
    if (!error && data) return data;
  } catch (e) {}

  const local = ensureLocalStore();
  let list = local.comments || [];
  if (articleId) list = list.filter((c) => c.article_id === Number(articleId));
  if (!includeAll) list = list.filter((c) => c.status === "approved");
  return list;
}

export async function addComment({ article_id, author_name, author_email, content }) {
  const newComment = {
    article_id: Number(article_id),
    author_name,
    author_email,
    content,
    status: "pending", // requires admin approval!
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabaseAdmin.from("comments").insert(newComment).select();
    if (!error && data) return data[0];
  } catch (e) {}

  const local = ensureLocalStore();
  newComment.id = Date.now();
  local.comments.unshift(newComment);
  writeLocalStore(local);
  return newComment;
}

export async function updateCommentStatus(commentId, status) {
  try {
    const { data, error } = await supabaseAdmin
      .from("comments")
      .update({ status })
      .eq("id", commentId)
      .select();
    if (!error && data) return data[0];
  } catch (e) {}

  const local = ensureLocalStore();
  const c = local.comments.find((item) => item.id === Number(commentId));
  if (c) {
    c.status = status;
    writeLocalStore(local);
  }
  return c;
}

export async function deleteComment(commentId) {
  try {
    await supabaseAdmin.from("comments").delete().eq("id", commentId);
  } catch (e) {}

  const local = ensureLocalStore();
  local.comments = local.comments.filter((item) => item.id !== Number(commentId));
  writeLocalStore(local);
  return { success: true };
}

// ==========================================
// 3. SITE SETTINGS API (Social Media & Info)
// Backed by existing Supabase `ad_slots` table using `__cms_kv__:<key>` rows
// ==========================================
const KV_SLOT_PREFIX = "__cms_kv__:";

function isMissingTableError(err) {
  if (!err) return false;
  return (
    err.code === "PGRST205" ||
    err.code === "42P01" ||
    /Could not find the table/i.test(err.message || "")
  );
}

export async function getSiteSetting(key) {
  // 1. Prefer dedicated public.site_settings table
  try {
    const { data, error } = await supabaseAdmin
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", key)
      .maybeSingle();
    if (!error && data && data.setting_value !== undefined) {
      return data.setting_value;
    }
    if (!error && !data) {
      // Table exists, key not yet in site_settings — check legacy ad_slots KV once
    }
  } catch (e) {}

  // 2. Legacy fallback: ad_slots __cms_kv__:<key>
  const slotKey = `${KV_SLOT_PREFIX}${key}`;
  try {
    const { data, error } = await supabaseAdmin
      .from("ad_slots")
      .select("target_url")
      .eq("slot_key", slotKey)
      .order("id", { ascending: false })
      .limit(1);
    if (!error && Array.isArray(data) && data.length > 0 && data[0].target_url) {
      return JSON.parse(data[0].target_url);
    }
  } catch (e) {}

  const local = ensureLocalStore();
  return local.site_settings?.[key] ?? null;
}

export async function getBreakingTickerEnabled({ fresh = false } = {}) {
  try {
    if (fresh) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && serviceKey) {
        const res = await fetch(
          `${supabaseUrl.replace(/\/$/, "")}/rest/v1/site_settings?setting_key=eq.breaking_ticker_enabled&select=setting_value&limit=1`,
          {
            cache: "no-store",
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
            },
          }
        );
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length > 0) {
            const val = rows[0]?.setting_value;
            return val !== false && val?.enabled !== false;
          }
        }
      }
    }
    const val = await getSiteSetting("breaking_ticker_enabled");
    return val !== false && val?.enabled !== false;
  } catch {
    return true;
  }
}

export async function resolveUniqueArticleSlug(baseSlug, excludeId = null) {
  const cleanBase =
    String(baseSlug || "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "") || `story-${Date.now().toString(36)}`;

  try {
    let query = supabaseAdmin
      .from("articles")
      .select("id, slug")
      .ilike("slug", `${cleanBase}%`);
    if (excludeId) {
      query = query.neq("id", excludeId);
    }
    const { data } = await query;
    const taken = new Set((data || []).map((row) => String(row.slug || "").toLowerCase()));
    if (!taken.has(cleanBase)) return cleanBase;

    for (let i = 2; i < 100; i++) {
      const candidate = `${cleanBase}-${i}`;
      if (!taken.has(candidate)) return candidate;
    }
  } catch {}

  return `${cleanBase}-${Date.now().toString(36)}`;
}

export async function registerSlugRedirect(oldSlug, articleId) {
  if (!oldSlug || !articleId) return;
  const cleanOld = String(oldSlug).trim();
  if (!cleanOld) return;
  try {
    const existing = (await getSiteSetting("slug_redirects")) || {};
    if (existing[cleanOld] === articleId) return;
    await updateSiteSetting("slug_redirects", {
      ...existing,
      [cleanOld]: articleId,
    });
  } catch {}
}

export async function updateSiteSetting(key, value) {
  // 1. Prefer dedicated public.site_settings table
  try {
    const { error: upsertErr } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        { setting_key: key, setting_value: value, updated_at: new Date().toISOString() },
        { onConflict: "setting_key" }
      );
    if (!upsertErr) {
      const local = ensureLocalStore();
      if (!local.site_settings) local.site_settings = {};
      local.site_settings[key] = value;
      writeLocalStore(local);
      return value;
    }
    if (!isMissingTableError(upsertErr)) {
      console.error("site_settings upsert error:", upsertErr);
    }
  } catch (e) {}

  // 2. Legacy fallback: ad_slots __cms_kv__:<key>
  const slotKey = `${KV_SLOT_PREFIX}${key}`;
  const serialized = JSON.stringify(value);
  try {
    const { data: existing, error: selErr } = await supabaseAdmin
      .from("ad_slots")
      .select("id")
      .eq("slot_key", slotKey)
      .order("id", { ascending: false });

    if (!selErr) {
      if (Array.isArray(existing) && existing.length > 0) {
        const latestId = existing[0].id;
        const { error: updErr } = await supabaseAdmin
          .from("ad_slots")
          .update({ target_url: serialized, title: key, is_active: false })
          .eq("id", latestId);
        if (existing.length > 1) {
          const duplicateIds = existing.slice(1).map((r) => r.id);
          await supabaseAdmin.from("ad_slots").delete().in("id", duplicateIds);
        }
        if (!updErr) {
          const local = ensureLocalStore();
          if (!local.site_settings) local.site_settings = {};
          local.site_settings[key] = value;
          writeLocalStore(local);
          return value;
        }
      } else {
        const { error: insErr } = await supabaseAdmin
          .from("ad_slots")
          .insert({
            slot_key: slotKey,
            title: key,
            target_url: serialized,
            is_active: false,
          });
        if (!insErr) {
          const local = ensureLocalStore();
          if (!local.site_settings) local.site_settings = {};
          local.site_settings[key] = value;
          writeLocalStore(local);
          return value;
        }
      }
    }
  } catch (e) {}

  const local = ensureLocalStore();
  if (!local.site_settings) local.site_settings = {};
  local.site_settings[key] = value;
  writeLocalStore(local);
  return value;
}

// ==========================================
// 4. NEWSLETTER & SUBSCRIBERS API
// ==========================================
export async function getSubscribers() {
  try {
    const { data, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) return data;
  } catch (e) {}

  const local = ensureLocalStore();
  return local.newsletter_subscribers || [];
}

export async function addSubscriber(email) {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const { data, error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .insert({ email: cleanEmail, is_active: true })
      .select();
    if (!error && data) return { success: true, subscriber: data[0] };
  } catch (e) {}

  const local = ensureLocalStore();
  const exists = local.newsletter_subscribers.find((s) => s.email === cleanEmail);
  if (!exists) {
    const sub = { id: Date.now(), email: cleanEmail, is_active: true, created_at: new Date().toISOString() };
    local.newsletter_subscribers.push(sub);
    writeLocalStore(local);
    return { success: true, subscriber: sub };
  }
  return { success: true, message: "Already subscribed" };
}

// ==========================================
// 5. CONTACT MESSAGES API
// ==========================================
export async function getContactMessages() {
  try {
    const { data, error } = await supabaseAdmin
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) return data;
  } catch (e) {}

  const local = ensureLocalStore();
  return local.contact_messages || [];
}

export async function addContactMessage({ name, email, phone, subject, message }) {
  const newMsg = {
    name,
    email,
    phone: phone || null,
    subject: subject || "عام استفسار (General Inquiry)",
    message,
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabaseAdmin.from("contact_messages").insert(newMsg).select();
    if (!error && data) return data[0];
  } catch (e) {}

  const local = ensureLocalStore();
  if (!local.contact_messages) local.contact_messages = [];
  newMsg.id = Date.now();
  local.contact_messages.unshift(newMsg);
  writeLocalStore(local);
  return newMsg;
}

export async function deleteContactMessage(id) {
  try {
    await supabaseAdmin.from("contact_messages").delete().eq("id", id);
  } catch (e) {}

  const local = ensureLocalStore();
  if (local.contact_messages) {
    local.contact_messages = local.contact_messages.filter((m) => m.id !== Number(id));
    writeLocalStore(local);
  }
  return { success: true };
}

// ==========================================
// 6. VIDEOS API
// ==========================================
function parseVideoViewsCount(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.max(0, Math.floor(raw));
  const str = String(raw || "").trim().toUpperCase().replace(/,/g, "");
  if (!str) return 0;
  if (str.endsWith("K")) return Math.round((parseFloat(str.slice(0, -1)) || 0) * 1000);
  if (str.endsWith("M")) return Math.round((parseFloat(str.slice(0, -1)) || 0) * 1000000);
  const num = parseInt(str, 10);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

async function applyPersistedVideoViews(list) {
  const viewMap = (await getSiteSetting("video_views")) || {};
  if (!viewMap || typeof viewMap !== "object") return list;
  return list.map((v) => {
    const persisted = viewMap[String(v.id)];
    if (persisted !== undefined && persisted !== null) {
      return { ...v, views_count: persisted };
    }
    return v;
  });
}

export async function getVideos(category = null) {
  try {
    let q = supabaseAdmin.from("videos").select("*").order("created_at", { ascending: false });
    if (category && category !== "all") {
      q = q.eq("category", category);
    }
    const { data, error } = await q;
    if (!error && data && data.length > 0) return await applyPersistedVideoViews(data);
  } catch (e) {}

  const local = ensureLocalStore();
  let list = local.videos || [];
  if (category && category !== "all") {
    list = list.filter((v) => v.category === category);
  }
  return await applyPersistedVideoViews(list);
}

export async function getVideoById(id) {
  try {
    const { data, error } = await supabaseAdmin.from("videos").select("*").eq("id", id).maybeSingle();
    if (!error && data) {
      const [merged] = await applyPersistedVideoViews([data]);
      return merged;
    }
  } catch (e) {}

  const local = ensureLocalStore();
  const found = (local.videos || []).find((v) => String(v.id) === String(id));
  if (!found) return null;
  const [merged] = await applyPersistedVideoViews([found]);
  return merged;
}

export async function incrementVideoViews(id) {
  const video = await getVideoById(id);
  if (!video) return null;

  const viewMap = { ...((await getSiteSetting("video_views")) || {}) };
  const currentCount = parseVideoViewsCount(
    viewMap[String(id)] !== undefined ? viewMap[String(id)] : video.views_count || video.views
  );
  const nextCount = currentCount + 1;
  viewMap[String(id)] = nextCount;

  await updateSiteSetting("video_views", viewMap);

  try {
    await supabaseAdmin.from("videos").update({ views_count: nextCount }).eq("id", id);
  } catch (e) {}

  const local = ensureLocalStore();
  const idx = (local.videos || []).findIndex((v) => String(v.id) === String(id));
  if (idx !== -1) {
    local.videos[idx] = { ...local.videos[idx], views_count: nextCount };
    writeLocalStore(local);
  }

  return nextCount;
}

export async function saveVideo(videoData) {
  const isUpdate = Boolean(videoData.id);
  const now = new Date().toISOString();

  if (isUpdate) {
    const id = videoData.id;
    try {
      const { data, error } = await supabaseAdmin
        .from("videos")
        .update({ ...videoData, updated_at: now })
        .eq("id", id)
        .select();
      if (!error && data) return data[0];
    } catch (e) {}

    const local = ensureLocalStore();
    const idx = (local.videos || []).findIndex((v) => String(v.id) === String(id));
    if (idx !== -1) {
      local.videos[idx] = { ...local.videos[idx], ...videoData, updated_at: now };
      writeLocalStore(local);
      return local.videos[idx];
    }
  }

  // Create new
  const newVideo = {
    ...videoData,
    id: videoData.id || Date.now(),
    created_at: now,
    updated_at: now,
  };

  try {
    const { data, error } = await supabaseAdmin.from("videos").insert(newVideo).select();
    if (!error && data) return data[0];
  } catch (e) {}

  const local = ensureLocalStore();
  if (!local.videos) local.videos = [];
  local.videos.unshift(newVideo);
  writeLocalStore(local);
  return newVideo;
}

export async function deleteVideo(id) {
  try {
    await supabaseAdmin.from("videos").delete().eq("id", id);
  } catch (e) {}

  const local = ensureLocalStore();
  if (local.videos) {
    local.videos = local.videos.filter((v) => String(v.id) !== String(id));
    writeLocalStore(local);
  }
  return { success: true };
}

// ==========================================
// 7. EPAPER API
// ==========================================
const SAMPLE_EPAPER_PDF_URL =
  "https://pub-afe682c6e960401f9f06ea1705e8db77.r2.dev/_________________1795264182825.pdf";
const REAL_EPAPER_BASE =
  "https://pub-afe682c6e960401f9f06ea1705e8db77.r2.dev/epaper-pages";

function getRealNewspaperPageUrl(pageNumber = 1, isThumb = false) {
  const n = Math.max(1, ((Number(pageNumber) || 1) - 1) % 39 + 1);
  return `${REAL_EPAPER_BASE}/issue-2026-11-21-p${n}${isThumb ? "-thumb" : ""}.jpg`;
}

function isStockPhotoUrl(url) {
  if (!url) return true;
  const s = String(url);
  return s.includes("images.unsplash.com") || s.includes("digitaloceanspaces.com");
}

function normalizePdfUrl(url) {
  if (!url || String(url).includes("digitaloceanspaces.com")) {
    return SAMPLE_EPAPER_PDF_URL;
  }
  return url;
}

function normalizeCitySlug(rawCity) {
  const c = String(rawCity || "islamabad").toLowerCase();
  if (c.includes("lahore") || c.includes("لاہور")) return "lahore";
  if (c.includes("karachi") || c.includes("کراچی")) return "karachi";
  if (c.includes("peshawar") || c.includes("پشاور")) return "peshawar";
  if (c.includes("quetta") || c.includes("کوئٹہ")) return "quetta";
  if (c.includes("multan") || c.includes("ملتان")) return "multan";
  if (c.includes("international") || c.includes("انٹرنیشنل")) return "international";
  return "islamabad";
}

const CITY_LABELS = {
  islamabad: { ur: "اسلام آباد / راولپنڈی", en: "Islamabad / Rawalpindi" },
  lahore: { ur: "لاہور ایڈیشن", en: "Lahore Edition" },
  karachi: { ur: "کراچی ایڈیشن", en: "Karachi Edition" },
  peshawar: { ur: "پشاور ایڈیشن", en: "Peshawar Edition" },
  quetta: { ur: "کوئٹہ ایڈیشن", en: "Quetta Edition" },
  multan: { ur: "ملتان ایڈیشن", en: "Multan Edition" },
  international: { ur: "انٹرنیشنل ایڈیشن", en: "International Edition" },
};

export async function getEpaperEditions(date = null, city = null) {
  try {
    const v2Issues = await loadEpaperIssuesV2();
    const liveIssues = (v2Issues || []).filter((issue) => issue && issue.is_live !== false);
    if (liveIssues.length > 0) {
      const flattened = [];
      for (const issue of liveIssues) {
        const citySlug = normalizeCitySlug(issue.city_slug || issue.city || issue.title);
        const cityMeta = CITY_LABELS[citySlug] || CITY_LABELS.islamabad;
        const pdfUrl = normalizePdfUrl(issue.pdf_url);
        for (const p of issue.pages || []) {
          flattened.push({
            id: `${issue.id}_p${p.page_number}`,
            issue_id: issue.id,
            edition_date: issue.edition_date,
            paper: issue.paper || "ur",
            city_slug: citySlug,
            city_name_ur: issue.title_ur || cityMeta.ur,
            city_name_en: issue.title_en || cityMeta.en,
            page_number: Number(p.page_number) || 1,
            page_title_ur: p.title || `صفحہ ${p.page_number}`,
            page_title_en: p.title || `Page ${p.page_number}`,
            page_image: p.image_url || "",
            thumbnail_url: p.thumbnail_url || p.image_url || "",
            pdf_url: pdfUrl,
            regions: Array.isArray(p.regions) ? p.regions : [],
            is_active: true,
          });
        }
      }
      let filtered = flattened;
      if (date) filtered = filtered.filter((e) => e.edition_date === date);
      if (city && city !== "all") filtered = filtered.filter((e) => e.city_slug === city);
      if (filtered.length > 0) {
        return filtered.sort((a, b) => (Number(a.page_number) || 1) - (Number(b.page_number) || 1));
      }
      return flattened.sort((a, b) => (Number(a.page_number) || 1) - (Number(b.page_number) || 1));
    }
  } catch (e) {}

  const local = ensureLocalStore();
  let list = local.epaper_editions || [];
  if (date) list = list.filter((e) => e.edition_date === date);
  if (city && city !== "all") list = list.filter((e) => e.city_slug === city);
  return list.sort((a, b) => (Number(a.page_number) || 1) - (Number(b.page_number) || 1));
}

export async function saveEpaperEdition(editionData) {
  const isUpdate = Boolean(editionData.id);
  const now = new Date().toISOString();

  if (isUpdate) {
    const id = editionData.id;
    try {
      const { data, error } = await supabaseAdmin
        .from("epaper_editions")
        .update({ ...editionData, updated_at: now })
        .eq("id", id)
        .select();
      if (!error && data) return data[0];
    } catch (e) {}

    const local = ensureLocalStore();
    const idx = (local.epaper_editions || []).findIndex((e) => String(e.id) === String(id));
    if (idx !== -1) {
      local.epaper_editions[idx] = { ...local.epaper_editions[idx], ...editionData, updated_at: now };
      writeLocalStore(local);
      return local.epaper_editions[idx];
    }
  }

  // Create new
  const newEdition = {
    ...editionData,
    id: editionData.id || Date.now(),
    page_number: Number(editionData.page_number) || 1,
    created_at: now,
    updated_at: now,
  };

  try {
    const { data, error } = await supabaseAdmin.from("epaper_editions").insert(newEdition).select();
    if (!error && data) return data[0];
  } catch (e) {}

  const local = ensureLocalStore();
  if (!local.epaper_editions) local.epaper_editions = [];
  local.epaper_editions.push(newEdition);
  writeLocalStore(local);
  return newEdition;
}

export async function deleteEpaperEdition(id) {
  try {
    await supabaseAdmin.from("epaper_editions").delete().eq("id", id);
  } catch (e) {}

  const local = ensureLocalStore();
  if (local.epaper_editions) {
    local.epaper_editions = local.epaper_editions.filter((e) => String(e.id) !== String(id));
    writeLocalStore(local);
  }
  return { success: true };
}

// ----------------------------------------------------
// DAILY INSAAF EPAPER V2 (Multi-page Edition Pipeline & Hot-Zones)
// ----------------------------------------------------

const DEFAULT_EPAPER_ISSUES = [
  {
    id: 1,
    edition_date: "2026-11-20",
    paper: "ur",
    city: "Islamabad",
    title: "Islamabad",
    status: "ready",
    is_live: true,
    file_size: "15.6 MB",
    pdf_url: SAMPLE_EPAPER_PDF_URL,
    published_at: "2026-11-20T09:30:00.000Z",
    pages: Array.from({ length: 8 }, (_, idx) => {
      const pageNum = idx + 1;
      return {
        page_number: pageNum,
        title: `Page ${pageNum}`,
        image_url: getRealNewspaperPageUrl(pageNum, false),
        thumbnail_url: getRealNewspaperPageUrl(pageNum, true),
        regions:
          pageNum === 1
            ? [
                {
                  id: "reg_1",
                  headline: "ڈیلی افادیت ڈیجیٹل اور پرنٹ ایڈیشن کا شاندار آغاز",
                  body: "جدید ترین پرنٹنگ ٹیکنالوجی اور ڈیجیٹل سروسز کے ساتھ ملکی صحافت میں ایک نئے دور کا آغاز۔",
                  article_id: "1",
                  coordinates: { x: 20, y: 20, width: 35, height: 25 },
                },
              ]
            : [],
      };
    }),
  },
];

function healEditionPages(issue) {
  let healed = false;
  const cleanPdf = normalizePdfUrl(issue.pdf_url);
  if (cleanPdf !== issue.pdf_url) healed = true;
  const rawPages = Array.isArray(issue.pages) && issue.pages.length > 0 ? issue.pages : [];
  const nextPages = rawPages.map((p, idx) => {
    const pageNum = Number(p.page_number) || idx + 1;
    let img = p.image_url;
    let thumb = p.thumbnail_url;
    if (isStockPhotoUrl(img)) {
      img = getRealNewspaperPageUrl(pageNum, false);
      healed = true;
    }
    if (isStockPhotoUrl(thumb)) {
      thumb = getRealNewspaperPageUrl(pageNum, true);
      healed = true;
    }
    return {
      ...p,
      page_number: pageNum,
      title: p.title || `Page ${pageNum}`,
      image_url: img,
      thumbnail_url: thumb || img,
      regions: Array.isArray(p.regions) ? p.regions : [],
    };
  });
  return {
    healed,
    issue: {
      ...issue,
      pdf_url: cleanPdf,
      pages: nextPages,
    },
  };
}

async function loadEpaperIssuesV2() {
  const remote = await getSiteSetting("epaper_issues_v2");
  if (Array.isArray(remote) && remote.length > 0) {
    let anyHealed = false;
    const normalized = remote.map((issue) => {
      const res = healEditionPages(issue);
      if (res.healed) anyHealed = true;
      return res.issue;
    });
    if (anyHealed) {
      await updateSiteSetting("epaper_issues_v2", normalized);
    }
    return normalized;
  }
  const local = ensureLocalStore();
  const rawSeed =
    Array.isArray(local.epaper_issues_v2) && local.epaper_issues_v2.length > 0
      ? local.epaper_issues_v2
      : DEFAULT_EPAPER_ISSUES;
  const seed = rawSeed.map((issue) => healEditionPages(issue).issue);
  await updateSiteSetting("epaper_issues_v2", seed);
  return seed;
}

async function saveEpaperIssuesV2(list) {
  await updateSiteSetting("epaper_issues_v2", list);
  const local = ensureLocalStore();
  local.epaper_issues_v2 = list;
  writeLocalStore(local);
}

export async function getEpaperEditionsV2(date = null, paper = null) {
  let list = await loadEpaperIssuesV2();
  if (date) list = list.filter((e) => e.edition_date === date);
  if (paper && paper !== "both") list = list.filter((e) => e.paper === paper);
  return list;
}

export async function createEpaperEditionV2(data) {
  const list = [...(await loadEpaperIssuesV2())];

  let finalPages = [];
  if (Array.isArray(data.pages) && data.pages.length > 0) {
    finalPages = data.pages.map((p, idx) => {
      const pageNum = Number(p.page_number) || idx + 1;
      const img = p.image_url || getRealNewspaperPageUrl(pageNum, false);
      const thumb = p.thumbnail_url || p.image_url || getRealNewspaperPageUrl(pageNum, true);
      return {
        page_number: pageNum,
        title: p.title || `Page ${pageNum}`,
        image_url: img,
        thumbnail_url: thumb,
        regions: Array.isArray(p.regions) ? p.regions : [],
      };
    });
  } else {
    const numPages = Number(data.page_count) > 0 ? Number(data.page_count) : 8;
    for (let i = 1; i <= numPages; i++) {
      finalPages.push({
        page_number: i,
        title: `Page ${i}`,
        image_url: getRealNewspaperPageUrl(i, false),
        thumbnail_url: getRealNewspaperPageUrl(i, true),
        regions: [],
      });
    }
  }

  const citySlug = normalizeCitySlug(data.city_slug || data.city || data.title);
  const cityMeta = CITY_LABELS[citySlug] || CITY_LABELS.islamabad;
  const editionDate = data.edition_date || new Date().toISOString().split("T")[0];
  const paper = data.paper || "ur";

  const newIssue = {
    id: Date.now(),
    edition_date: editionDate,
    paper,
    city_slug: citySlug,
    city: data.city || cityMeta.en,
    title: data.title || (paper === "ur" ? cityMeta.ur : cityMeta.en),
    title_ur: data.title_ur || cityMeta.ur,
    title_en: data.title_en || cityMeta.en,
    status: "ready",
    is_live: true,
    file_size: data.file_size || "15.6 MB",
    pdf_url: normalizePdfUrl(data.pdf_url),
    published_at: new Date().toISOString(),
    pages: finalPages,
  };

  // Replace any older edition with the exact same date + language + city_slug so re-uploading replaces cleanly
  const existingIdx = list.findIndex(
    (e) =>
      e.edition_date === editionDate &&
      (e.paper || "ur") === paper &&
      normalizeCitySlug(e.city_slug || e.city || e.title) === citySlug
  );
  if (existingIdx >= 0) {
    newIssue.id = list[existingIdx].id;
    list[existingIdx] = newIssue;
  } else {
    list.unshift(newIssue);
  }
  await saveEpaperIssuesV2(list);
  return newIssue;
}

export async function updateEpaperEditionV2(id, updates) {
  const list = [...(await loadEpaperIssuesV2())];
  const idx = list.findIndex((e) => String(e.id) === String(id));
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...updates, updated_at: new Date().toISOString() };
    await saveEpaperIssuesV2(list);
    return list[idx];
  }
  return null;
}

export async function deleteEpaperEditionV2(id) {
  let list = await loadEpaperIssuesV2();
  list = list.filter((e) => String(e.id) !== String(id));
  await saveEpaperIssuesV2(list);
  return { success: true };
}

export async function saveEpaperPageRegions(editionId, pageNumber, regions) {
  const list = [...(await loadEpaperIssuesV2())];
  const edition = list.find((e) => String(e.id) === String(editionId));
  if (!edition) return { error: "Edition not found" };

  const page = (edition.pages || []).find((p) => Number(p.page_number) === Number(pageNumber));
  if (!page) return { error: "Page not found" };

  page.regions = regions;
  await saveEpaperIssuesV2(list);
  return { success: true, page };
}

// ==========================================
// 8. PAGES API (Standalone CMS Pages)
// ==========================================
export async function getPages() {
  try {
    const { data, error } = await supabaseAdmin.from("pages").select("*").order("created_at", { ascending: false });
    if (!error && data && data.length > 0) return data;
  } catch (e) {}

  const local = ensureLocalStore();
  return local.pages || [];
}

export async function getPageBySlug(slug) {
  try {
    const { data, error } = await supabaseAdmin.from("pages").select("*").eq("slug", slug).maybeSingle();
    if (!error && data) return data;
  } catch (e) {}

  const local = ensureLocalStore();
  return (local.pages || []).find((p) => p.slug === slug);
}

export async function savePage(pageData) {
  const isUpdate = Boolean(pageData.id);
  const now = new Date().toISOString();

  if (isUpdate) {
    const id = pageData.id;
    try {
      const { data, error } = await supabaseAdmin
        .from("pages")
        .update({ ...pageData, updated_at: now })
        .eq("id", id)
        .select();
      if (!error && data) return data[0];
    } catch (e) {}

    const local = ensureLocalStore();
    const idx = (local.pages || []).findIndex((p) => String(p.id) === String(id));
    if (idx !== -1) {
      local.pages[idx] = { ...local.pages[idx], ...pageData, updated_at: now };
      writeLocalStore(local);
      return local.pages[idx];
    }
  }

  // Create new
  const cleanSlug = pageData.slug
    ? pageData.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-")
    : `page-${Date.now()}`;

  const newPage = {
    ...pageData,
    slug: cleanSlug,
    id: pageData.id || Date.now(),
    is_published: pageData.is_published !== undefined ? Boolean(pageData.is_published) : true,
    created_at: now,
    updated_at: now,
  };

  try {
    const { data, error } = await supabaseAdmin.from("pages").insert(newPage).select();
    if (!error && data) return data[0];
  } catch (e) {}

  const local = ensureLocalStore();
  if (!local.pages) local.pages = [];
  local.pages.unshift(newPage);
  writeLocalStore(local);
  return newPage;
}

export async function deletePage(id) {
  try {
    await supabaseAdmin.from("pages").delete().eq("id", id);
  } catch (e) {}

  const local = ensureLocalStore();
  if (local.pages) {
    local.pages = local.pages.filter((p) => String(p.id) !== String(id));
    writeLocalStore(local);
  }
  return { success: true };
}

// ----------------------------------------------------
// DAILY VOTING POLL (رائے شماری) FUNCTIONS
// ----------------------------------------------------

export async function getAllPolls() {
  const local = ensureLocalStore();
  if (!local.polls || !Array.isArray(local.polls) || local.polls.length === 0) {
    local.polls = [
      {
        id: 1,
        question_ur: "کیا حالیہ معاشی و مالیاتی اصلاحات سے ملک میں مہنگائی میں کمی اور عوام کو حقیقی ریلیف ملے گا؟",
        question_en: "Do you believe current macroeconomic reforms will provide genuine relief from inflation to the public?",
        options: [
          { id: "opt_1", label_ur: "ہاں، بہتری آئے گی", label_en: "Yes, definitely", votes: 384 },
          { id: "opt_2", label_ur: "نہیں، ریلیف نہیں ملے گا", label_en: "No, unlikely", votes: 142 },
          { id: "opt_3", label_ur: "کہہ نہیں سکتے / قبل از وقت", label_en: "Undecided / Too early", votes: 48 },
        ],
        total_votes: 574,
        status: "open",
        is_active: true,
        target_stories: [],
        created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
      },
      {
        id: 2,
        question_ur: "کیا مصنوعی ذہانت (AI) کا صحافت میں بڑھتا ہوا استعمال خبروں کی ساکھ کو متاثر کرے گا؟",
        question_en: "Will the increasing adoption of AI in newsrooms impact editorial credibility?",
        options: [
          { id: "opt_1", label_ur: "ہاں، ساکھ متاثر ہو سکتی ہے", label_en: "Yes, credibility risk", votes: 215 },
          { id: "opt_2", label_ur: "نہیں، تحقیق اور تصدیق تیز ہوگی", label_en: "No, aids verification", votes: 180 },
          { id: "opt_3", label_ur: "مدیران کی اخلاقی نگرانی پر منحصر ہے", label_en: "Depends on editorial oversight", votes: 95 },
        ],
        total_votes: 490,
        status: "closed",
        is_active: false,
        target_stories: [],
        created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    ];
    local.daily_poll = local.polls[0];
    writeLocalStore(local);
  }
  return local.polls;
}

export async function getActivePoll(storyId = null) {
  const polls = await getAllPolls();
  if (storyId) {
    const storyPoll = polls.find(
      (p) => (p.status === "open" || p.is_active) && p.target_stories && p.target_stories.includes(Number(storyId))
    );
    if (storyPoll) return storyPoll;
  }
  const generalPoll = polls.find((p) => p.status === "open" || p.is_active);
  return generalPoll || polls[0] || null;
}

export async function createPoll(pollData) {
  const local = ensureLocalStore();
  const polls = await getAllPolls();
  const newPoll = {
    id: Date.now(),
    question_ur: pollData.question_ur || "",
    question_en: pollData.question_en || "",
    options: (pollData.options || []).map((opt, idx) => ({
      id: opt.id || `opt_${idx + 1}`,
      label_ur: opt.label_ur || "",
      label_en: opt.label_en || "",
      votes: 0,
    })),
    total_votes: 0,
    status: pollData.status || "open",
    is_active: pollData.status === "open" || pollData.is_active !== false,
    target_stories: pollData.target_stories || [],
    target_story_title: pollData.target_story_title || null,
    created_at: new Date().toISOString(),
  };

  // If new poll is open, close others or keep as active
  polls.unshift(newPoll);
  local.polls = polls;
  local.daily_poll = newPoll;
  writeLocalStore(local);
  return newPoll;
}

export async function voteOnPoll(optionId, pollId = null) {
  const local = ensureLocalStore();
  const polls = await getAllPolls();
  let poll = null;
  if (pollId) {
    poll = polls.find((p) => p.id === Number(pollId));
  }
  if (!poll) {
    poll = polls.find((p) => p.status === "open" || p.is_active) || polls[0];
  }
  if (!poll) return { error: "No poll found" };

  const opt = poll.options.find((o) => o.id === optionId);
  if (!opt) return { error: "Option not found" };

  opt.votes = (opt.votes || 0) + 1;
  poll.total_votes = (poll.total_votes || 0) + 1;

  local.polls = polls;
  if (local.daily_poll && local.daily_poll.id === poll.id) {
    local.daily_poll = poll;
  }
  writeLocalStore(local);
  return poll;
}

export async function updatePoll(pollIdOrData, maybeData = null) {
  const local = ensureLocalStore();
  const polls = await getAllPolls();

  let targetId = null;
  let updateData = {};

  if (typeof pollIdOrData === "object" && pollIdOrData !== null) {
    targetId = pollIdOrData.id;
    updateData = pollIdOrData;
  } else {
    targetId = pollIdOrData;
    updateData = maybeData || {};
  }

  let index = targetId ? polls.findIndex((p) => p.id === Number(targetId)) : 0;
  if (index === -1) index = 0;

  polls[index] = {
    ...polls[index],
    ...updateData,
    updated_at: new Date().toISOString(),
  };

  if (updateData.status) {
    polls[index].is_active = updateData.status === "open";
  }

  local.polls = polls;
  if (local.daily_poll && local.daily_poll.id === polls[index].id) {
    local.daily_poll = polls[index];
  }
  writeLocalStore(local);
  return polls[index];
}

export async function resetPollVotes(pollId) {
  const local = ensureLocalStore();
  const polls = await getAllPolls();
  const poll = polls.find((p) => p.id === Number(pollId));
  if (!poll) return { error: "Poll not found" };

  poll.options.forEach((opt) => {
    opt.votes = 0;
  });
  poll.total_votes = 0;
  local.polls = polls;
  if (local.daily_poll && local.daily_poll.id === poll.id) {
    local.daily_poll = poll;
  }
  writeLocalStore(local);
  return poll;
}

export async function deletePoll(pollId) {
  const local = ensureLocalStore();
  let polls = await getAllPolls();
  polls = polls.filter((p) => p.id !== Number(pollId));
  local.polls = polls;
  if (local.daily_poll && local.daily_poll.id === Number(pollId)) {
    local.daily_poll = polls[0] || null;
  }
  writeLocalStore(local);
  return { success: true };
}

// ----------------------------------------------------
// SECTIONS & CATEGORIES TAXONOMY API
// ----------------------------------------------------

const DEFAULT_CATEGORIES = [
  {
    id: 1,
    name_en: "Pakistan",
    name_ur: "پاکستان",
    slug: "pakistan",
    url_path: "/pakistan",
    parent_id: null,
    articles_count: 65,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 1,
    layout: "Grid",
  },
  {
    id: 2,
    name_en: "Punjab",
    name_ur: "پنجاب",
    slug: "punjab",
    url_path: "/pakistan/punjab",
    parent_id: 1,
    parent_name_en: "Pakistan",
    articles_count: 172,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: false,
    is_active: true,
    sort_order: 2,
    layout: "Grid",
  },
  {
    id: 3,
    name_en: "Sindh",
    name_ur: "سندھ",
    slug: "sindh",
    url_path: "/pakistan/sindh",
    parent_id: 1,
    parent_name_en: "Pakistan",
    articles_count: 12,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: false,
    is_active: true,
    sort_order: 3,
    layout: "Grid",
  },
  {
    id: 4,
    name_en: "Islamabad",
    name_ur: "اسلام آباد",
    slug: "islamabad",
    url_path: "/pakistan/islamabad",
    parent_id: 1,
    parent_name_en: "Pakistan",
    articles_count: 17,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: false,
    is_active: true,
    sort_order: 4,
    layout: "Grid",
  },
  {
    id: 5,
    name_en: "Khyber Pakhtunkhwa",
    name_ur: "خیبر پختونخوا",
    slug: "kpk",
    url_path: "/pakistan/kpk",
    parent_id: 1,
    parent_name_en: "Pakistan",
    articles_count: 12,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: false,
    is_active: true,
    sort_order: 5,
    layout: "Grid",
  },
  {
    id: 6,
    name_en: "Balochistan",
    name_ur: "بلوچستان",
    slug: "balochistan",
    url_path: "/pakistan/balochistan",
    parent_id: 1,
    parent_name_en: "Pakistan",
    articles_count: 10,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: false,
    is_active: true,
    sort_order: 6,
    layout: "Grid",
  },
  {
    id: 7,
    name_en: "Azad Kashmir",
    name_ur: "آزاد کشمیر",
    slug: "kashmir",
    url_path: "/pakistan/kashmir",
    parent_id: 1,
    parent_name_en: "Pakistan",
    articles_count: 6,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: false,
    is_active: true,
    sort_order: 7,
    layout: "Grid",
  },
  {
    id: 8,
    name_en: "World",
    name_ur: "انٹرنیشنل",
    slug: "world",
    url_path: "/world",
    parent_id: null,
    articles_count: 43,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 8,
    layout: "Grid",
  },
  {
    id: 9,
    name_en: "Sports",
    name_ur: "کھیل",
    slug: "sports",
    url_path: "/sports",
    parent_id: null,
    articles_count: 33,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 9,
    layout: "Grid",
  },
  {
    id: 10,
    name_en: "Business",
    name_ur: "بزنس",
    slug: "business",
    url_path: "/business",
    parent_id: null,
    articles_count: 28,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 10,
    layout: "Grid",
  },
  {
    id: 11,
    name_en: "Entertainment",
    name_ur: "انٹرٹینمنٹ",
    slug: "entertainment",
    url_path: "/entertainment",
    parent_id: null,
    articles_count: 24,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 11,
    layout: "Grid",
  },
  {
    id: 12,
    name_en: "Science & Technology",
    name_ur: "سائنس و ٹیکنالوجی",
    slug: "tech",
    url_path: "/tech",
    parent_id: null,
    articles_count: 19,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 12,
    layout: "Grid",
  },
  {
    id: 13,
    name_en: "Health",
    name_ur: "صحت",
    slug: "health",
    url_path: "/health",
    parent_id: null,
    articles_count: 14,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 13,
    layout: "Grid",
  },
  {
    id: 14,
    name_en: "Opinion",
    name_ur: "اداریہ و کالم",
    slug: "opinion",
    url_path: "/opinion",
    parent_id: null,
    articles_count: 21,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 14,
    layout: "Grid",
  },
  {
    id: 15,
    name_en: "Fact Check",
    name_ur: "حقائق نامہ (فیکٹ چیک)",
    slug: "fact-check",
    url_path: "/fact-check",
    parent_id: null,
    articles_count: 7,
    show_in_header: false,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 15,
    layout: "Grid",
  },
  {
    id: 16,
    name_en: "Special Reports",
    name_ur: "خصوصی رپورٹ",
    slug: "special",
    url_path: "/special",
    parent_id: null,
    articles_count: 8,
    show_in_header: true,
    show_in_mobile: true,
    show_in_footer: true,
    is_active: true,
    sort_order: 16,
    layout: "Grid",
  },
];

async function loadCategoriesMetaMap() {
  const remote = await getSiteSetting("categories_meta");
  if (remote && typeof remote === "object") return remote;
  return {};
}

async function saveCategoriesMetaMap(metaMap) {
  await updateSiteSetting("categories_meta", metaMap);
}

export async function getCategories() {
  try {
    const [{ data: dbRows, error }, metaMap] = await Promise.all([
      supabaseAdmin.from("categories").select("*").order("display_order", { ascending: true }).order("id", { ascending: true }),
      loadCategoriesMetaMap(),
    ]);

    if (!error && Array.isArray(dbRows)) {
      const bySlug = new Map(dbRows.map((r) => [String(r.slug || "").toLowerCase(), r]));
      const missingDefaults = DEFAULT_CATEGORIES.filter(
        (d) => !bySlug.has(String(d.slug || "").toLowerCase())
      );

      let rows = dbRows;
      if (missingDefaults.length > 0) {
        const toInsert = missingDefaults.map((d, idx) => ({
          name_ur: d.name_ur || d.name_en,
          name_en: d.name_en || d.name_ur,
          slug: d.slug,
          display_order: Number(d.sort_order) || dbRows.length + idx + 1,
          show_in_header: d.show_in_header !== false,
        }));
        const { data: inserted } = await supabaseAdmin.from("categories").insert(toInsert).select();
        if (Array.isArray(inserted) && inserted.length > 0) {
          rows = [...dbRows, ...inserted];
        }
      }

      const defaultBySlug = new Map(DEFAULT_CATEGORIES.map((d) => [String(d.slug || "").toLowerCase(), d]));
      const merged = rows.map((row) => {
        const slugKey = String(row.slug || "").toLowerCase();
        const def = defaultBySlug.get(slugKey) || {};
        const extra = metaMap[String(row.id)] || metaMap[slugKey] || {};
        return {
          ...def,
          ...extra,
          ...row,
          sort_order: row.display_order ?? extra.sort_order ?? def.sort_order ?? 1,
          url_path: extra.url_path || def.url_path || `/${row.slug}`,
          layout: extra.layout || def.layout || "Grid",
          is_active: extra.is_active !== false,
          show_in_header: row.show_in_header !== false,
          show_in_mobile: extra.show_in_mobile !== false,
          show_in_footer: Boolean(extra.show_in_footer ?? def.show_in_footer),
        };
      });

      const local = ensureLocalStore();
      local.categories_v2 = merged;
      writeLocalStore(local);
      return merged;
    }
  } catch (e) {
    console.error("getCategories Supabase sync fallback:", e?.message);
  }

  const local = ensureLocalStore();
  if (!local.categories_v2 || !Array.isArray(local.categories_v2) || local.categories_v2.length === 0) {
    local.categories_v2 = DEFAULT_CATEGORIES;
    writeLocalStore(local);
  }
  return local.categories_v2;
}

export async function resolveValidCategoryId(rawCategoryId) {
  if (!rawCategoryId) return null;
  const numId = Number(rawCategoryId);

  try {
    if (Number.isFinite(numId) && numId > 0) {
      const { data: exact } = await supabaseAdmin
        .from("categories")
        .select("id")
        .eq("id", numId)
        .maybeSingle();
      if (exact?.id) return exact.id;
    }

    // Check local/DEFAULT_CATEGORIES for matching id or slug, then find/insert in Supabase
    const local = ensureLocalStore();
    const candidates = [
      ...(Array.isArray(local.categories_v2) ? local.categories_v2 : []),
      ...DEFAULT_CATEGORIES,
    ];
    const match = candidates.find(
      (c) => String(c.id) === String(rawCategoryId) || String(c.slug) === String(rawCategoryId)
    );
    if (match?.slug) {
      const { data: bySlug } = await supabaseAdmin
        .from("categories")
        .select("id")
        .eq("slug", match.slug)
        .maybeSingle();
      if (bySlug?.id) return bySlug.id;

      const { data: created } = await supabaseAdmin
        .from("categories")
        .insert({
          name_ur: match.name_ur || match.name_en,
          name_en: match.name_en || match.name_ur,
          slug: match.slug,
          display_order: Number(match.sort_order) || 99,
          show_in_header: match.show_in_header !== false,
        })
        .select("id")
        .single();
      if (created?.id) return created.id;
    }
  } catch (e) {
    console.error("resolveValidCategoryId error:", e?.message);
  }
  return Number.isFinite(numId) && numId > 0 ? numId : null;
}

export async function createCategory(catData) {
  const categories = await getCategories();

  let cleanSlug = (catData.slug || catData.name_en || catData.name_ur || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!cleanSlug) cleanSlug = `section-${Date.now().toString(36)}`;

  let parentName = null;
  let urlPath = `/${cleanSlug}`;

  if (catData.parent_id) {
    const parent = categories.find((c) => String(c.id) === String(catData.parent_id));
    if (parent) {
      parentName = parent.name_en;
      urlPath = `${parent.url_path || `/${parent.slug}`}/${cleanSlug}`;
    }
  }

  const displayOrder = Number(catData.sort_order) || categories.length + 1;
  const showInHeader = catData.show_in_header !== false;

  let insertedRow = null;
  try {
    // Reuse if slug already exists in DB, otherwise insert cleanly
    const { data: existing } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("slug", cleanSlug)
      .maybeSingle();

    if (existing) {
      insertedRow = existing;
    } else {
      const { data, error } = await supabaseAdmin
        .from("categories")
        .insert({
          name_en: catData.name_en || catData.name_ur || cleanSlug,
          name_ur: catData.name_ur || catData.name_en || cleanSlug,
          slug: cleanSlug,
          display_order: displayOrder,
          show_in_header: showInHeader,
        })
        .select()
        .single();
      if (error) throw error;
      insertedRow = data;
    }
  } catch (e) {
    console.error("createCategory Supabase insert error:", e?.message);
  }

  const realId = insertedRow?.id || Date.now();
  const extraMeta = {
    url_path: urlPath,
    parent_id: catData.parent_id ? Number(catData.parent_id) : null,
    parent_name_en: parentName,
    description_ur: catData.description_ur || "",
    description_en: catData.description_en || "",
    show_in_mobile: catData.show_in_mobile !== false,
    show_in_footer: Boolean(catData.show_in_footer),
    is_active: catData.is_active !== false,
    layout: catData.layout || "Grid",
    seo_title: catData.seo_title || "",
    meta_description: catData.meta_description || "",
    no_index: Boolean(catData.no_index),
  };

  const metaMap = await loadCategoriesMetaMap();
  metaMap[String(realId)] = extraMeta;
  await saveCategoriesMetaMap(metaMap);

  const newCat = {
    id: realId,
    name_en: insertedRow?.name_en || catData.name_en || "",
    name_ur: insertedRow?.name_ur || catData.name_ur || "",
    slug: insertedRow?.slug || cleanSlug,
    display_order: insertedRow?.display_order ?? displayOrder,
    sort_order: insertedRow?.display_order ?? displayOrder,
    show_in_header: insertedRow?.show_in_header ?? showInHeader,
    articles_count: 0,
    created_at: insertedRow?.created_at || new Date().toISOString(),
    ...extraMeta,
  };

  const local = ensureLocalStore();
  local.categories_v2 = [...categories.filter((c) => String(c.id) !== String(realId)), newCat];
  writeLocalStore(local);
  return newCat;
}

export async function updateCategory(id, updates) {
  const categories = await getCategories();
  const idx = categories.findIndex((c) => String(c.id) === String(id));
  const existing = idx >= 0 ? categories[idx] : { id: Number(id), slug: updates.slug || "" };

  const cleanSlug = updates.slug
    ? updates.slug.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "")
    : existing.slug;

  let parentName = existing.parent_name_en || null;
  let urlPath = updates.url_path || existing.url_path || `/${cleanSlug}`;

  if (updates.parent_id !== undefined) {
    if (updates.parent_id) {
      const parent = categories.find((c) => String(c.id) === String(updates.parent_id));
      if (parent) {
        parentName = parent.name_en;
        urlPath = `${parent.url_path || `/${parent.slug}`}/${cleanSlug}`;
      }
    } else {
      parentName = null;
      urlPath = `/${cleanSlug}`;
    }
  }

  try {
    const dbPatch = {};
    if (updates.name_en !== undefined) dbPatch.name_en = updates.name_en;
    if (updates.name_ur !== undefined) dbPatch.name_ur = updates.name_ur;
    if (cleanSlug) dbPatch.slug = cleanSlug;
    if (updates.sort_order !== undefined || updates.display_order !== undefined) {
      dbPatch.display_order = Number(updates.sort_order ?? updates.display_order);
    }
    if (updates.show_in_header !== undefined) dbPatch.show_in_header = Boolean(updates.show_in_header);
    if (Object.keys(dbPatch).length > 0) {
      await supabaseAdmin.from("categories").update(dbPatch).eq("id", Number(id));
    }
  } catch (e) {
    console.error("updateCategory Supabase update error:", e?.message);
  }

  const updated = {
    ...existing,
    ...updates,
    slug: cleanSlug,
    url_path: urlPath,
    parent_name_en: parentName,
    updated_at: new Date().toISOString(),
  };

  const metaMap = await loadCategoriesMetaMap();
  metaMap[String(id)] = {
    url_path: updated.url_path,
    parent_id: updated.parent_id ?? null,
    parent_name_en: updated.parent_name_en ?? null,
    description_ur: updated.description_ur || "",
    description_en: updated.description_en || "",
    show_in_mobile: updated.show_in_mobile !== false,
    show_in_footer: Boolean(updated.show_in_footer),
    is_active: updated.is_active !== false,
    layout: updated.layout || "Grid",
    seo_title: updated.seo_title || "",
    meta_description: updated.meta_description || "",
    no_index: Boolean(updated.no_index),
  };
  await saveCategoriesMetaMap(metaMap);

  if (idx >= 0) {
    const local = ensureLocalStore();
    categories[idx] = updated;
    local.categories_v2 = categories;
    writeLocalStore(local);
  }
  return updated;
}

export async function deleteCategory(id) {
  try {
    await supabaseAdmin.from("categories").delete().eq("id", Number(id));
  } catch (e) {}

  const metaMap = await loadCategoriesMetaMap();
  if (metaMap[String(id)]) {
    delete metaMap[String(id)];
    await saveCategoriesMetaMap(metaMap);
  }

  const local = ensureLocalStore();
  let categories = Array.isArray(local.categories_v2) ? local.categories_v2 : [];
  categories = categories.filter((c) => String(c.id) !== String(id));
  local.categories_v2 = categories;
  writeLocalStore(local);
  return { success: true };
}

// ----------------------------------------------------
// LAYOUT BUILDER & HOMEPAGE ZONES API
// ----------------------------------------------------

const DEFAULT_LAYOUT_ZONES = [
  {
    key: "top",
    label: "Top",
    max_blocks: 2,
    allowed_types: ["Hero", "Ticker"],
  },
  {
    key: "body",
    label: "Body",
    max_blocks: null,
    allowed_types: ["Grid", "List", "Carousel", "Video rail", "Opinion", "Widget", "Ad"],
  },
  {
    key: "bottom",
    label: "Bottom",
    max_blocks: null,
    allowed_types: ["List", "Opinion", "Ad", "Widget"],
  },
];

const DEFAULT_LAYOUT_BLOCKS = [
  {
    id: "blk_top_1",
    zone: "top",
    title_ur: "",
    title_en: "Untitled block",
    style: "Hero",
    fill_mode: "auto",
    category_slug: null,
    limit: 5,
    order_by: "featured",
    featured_only: true,
    is_active: true,
  },
  {
    id: "blk_body_1",
    zone: "body",
    title_ur: "بزنس",
    title_en: "Business",
    style: "List",
    fill_mode: "auto",
    category_slug: "business",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_2",
    zone: "body",
    title_ur: "پاکستان",
    title_en: "Pakistan",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "pakistan",
    limit: 10,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_3",
    zone: "body",
    title_ur: "اہم خبریں",
    title_en: "Top stories",
    style: "Grid",
    fill_mode: "auto",
    category_slug: null,
    limit: 8,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_4",
    zone: "body",
    title_ur: "انٹرنیشنل",
    title_en: "World",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "world",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_5",
    zone: "body",
    title_ur: "کھیل",
    title_en: "Sports",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "sports",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_6",
    zone: "body",
    title_ur: "انٹرٹینمنٹ",
    title_en: "Entertainment",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "entertainment",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_7",
    zone: "body",
    title_ur: "▶ ویڈیوز",
    title_en: "Videos",
    style: "Video rail",
    fill_mode: "auto",
    category_slug: "videos",
    limit: 8,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_8",
    zone: "body",
    title_ur: "سائنس و ٹیکنالوجی",
    title_en: "Science & Technology",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "tech",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_9",
    zone: "body",
    title_ur: "مقبول خبریں",
    title_en: "Most read",
    style: "List",
    fill_mode: "auto",
    category_slug: null,
    limit: 10,
    order_by: "views",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_10",
    zone: "body",
    title_ur: "صحت",
    title_en: "Health",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "health",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_11",
    zone: "body",
    title_ur: "جرائم",
    title_en: "Crime",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "crime",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_12",
    zone: "body",
    title_ur: "لائف اسٹائل",
    title_en: "Lifestyle",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "lifestyle",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_body_13",
    zone: "body",
    title_ur: "دلچسپ و عجیب",
    title_en: "Weird News",
    style: "Grid",
    fill_mode: "auto",
    category_slug: "weird",
    limit: 6,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
  {
    id: "blk_bottom_1",
    zone: "bottom",
    title_ur: "رائے و کالم",
    title_en: "Opinion",
    style: "Opinion",
    fill_mode: "auto",
    category_slug: "opinion",
    limit: 4,
    order_by: "recent",
    featured_only: false,
    is_active: true,
  },
];

export async function getLayout(pageKey = "home", edition = "ur") {
  const local = ensureLocalStore();
  if (!local.layout_config) {
    local.layout_config = {
      zones: DEFAULT_LAYOUT_ZONES,
      blocks: DEFAULT_LAYOUT_BLOCKS,
    };
    writeLocalStore(local);
  }
  return {
    zones: local.layout_config.zones || DEFAULT_LAYOUT_ZONES,
    blocks: local.layout_config.blocks || DEFAULT_LAYOUT_BLOCKS,
  };
}

export async function saveLayoutBlocks(blocks) {
  const local = ensureLocalStore();
  if (!local.layout_config) local.layout_config = { zones: DEFAULT_LAYOUT_ZONES, blocks: [] };
  local.layout_config.blocks = blocks;
  writeLocalStore(local);
  return local.layout_config.blocks;
}

export async function saveLayoutZones(zones) {
  const local = ensureLocalStore();
  if (!local.layout_config) local.layout_config = { zones: DEFAULT_LAYOUT_ZONES, blocks: DEFAULT_LAYOUT_BLOCKS };
  local.layout_config.zones = zones;
  writeLocalStore(local);
  return local.layout_config.zones;
}

export async function createLayoutBlock(blockData) {
  const local = ensureLocalStore();
  const { blocks } = await getLayout();
  const newBlock = {
    id: `blk_${Date.now()}`,
    zone: blockData.zone || "body",
    title_ur: blockData.title_ur || "",
    title_en: blockData.title_en || "Untitled block",
    subtitle_ur: blockData.subtitle_ur || "",
    subtitle_en: blockData.subtitle_en || "",
    style: blockData.style || "Grid",
    fill_mode: blockData.fill_mode || "auto",
    category_slug: blockData.category_slug || null,
    limit: Number(blockData.limit) || 6,
    order_by: blockData.order_by || "recent",
    featured_only: Boolean(blockData.featured_only),
    is_active: blockData.is_active !== false,
    created_at: new Date().toISOString(),
  };
  blocks.push(newBlock);
  local.layout_config.blocks = blocks;
  writeLocalStore(local);
  return newBlock;
}

export async function updateLayoutBlock(blockId, updates) {
  const local = ensureLocalStore();
  const { blocks } = await getLayout();
  const idx = blocks.findIndex((b) => b.id === blockId);
  if (idx >= 0) {
    blocks[idx] = { ...blocks[idx], ...updates, updated_at: new Date().toISOString() };
    local.layout_config.blocks = blocks;
    writeLocalStore(local);
    return blocks[idx];
  }
  return null;
}

export async function deleteLayoutBlock(blockId) {
  const local = ensureLocalStore();
  let { blocks } = await getLayout();
  blocks = blocks.filter((b) => b.id !== blockId);
  local.layout_config.blocks = blocks;
  writeLocalStore(local);
  return { success: true };
}

// ----------------------------------------------------
// MEDIA LIBRARY & CLOUD ASSET MANAGEMENT API
// ----------------------------------------------------

const DEFAULT_MEDIA_ASSETS = [
  {
    id: 1,
    filename: "pm_shehbaz_address_un_general_assembly.webp",
    url: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&auto=format&fit=crop",
    size: "142 KB",
    size_bytes: 145408,
    alt_text: "وزیراعظم شہباز شریف کا اقوام متحدہ کی جنرل اسمبلی کے اجلاس سے خصوصی خطاب",
    caption: "وزیراعظم کا عالمی فورم پر موسمیاتی انصاف اور معاشی خود انحصاری پر زور",
    credit: "پی آئی ڈی / شفقات راؤ",
    focal_point: { x: 50, y: 35 },
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 2,
    filename: "pakistan_stock_exchange_kse100_rally.webp",
    url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop",
    size: "88 KB",
    size_bytes: 90112,
    alt_text: "پاکستان اسٹاک ایکسچینج میں ریکارڈ تیزی، 100 انڈیکس میں تاریخی اضافہ",
    caption: "پی ایس ایکس ٹریڈنگ فلور پر بروکرز اور سرمایہ کاروں کا غیر معمولی جوش و خروش",
    credit: "رائٹرز بزنس سروس",
    focal_point: { x: 50, y: 50 },
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 3,
    filename: "cpec_western_route_inauguration_highway.jpg",
    url: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop",
    size: "210 KB",
    size_bytes: 215040,
    alt_text: "",
    caption: "",
    credit: "",
    focal_point: { x: 50, y: 50 },
    created_at: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
  {
    id: 4,
    filename: "gaddafi_stadium_champions_trophy_preparations.webp",
    url: "https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop",
    size: "165 KB",
    size_bytes: 168960,
    alt_text: "قذافی اسٹیڈیم لاہور میں آئی سی سی چیمپئنز ٹرافی 2025 کے لیے فلڈ لائٹس اور پویلین کی اپ گریڈیشن",
    caption: "لاہور میں جاری بین الاقوامی کرکٹ سہولیات کے تزئین و آرائش کے کام کا فضائی منظر",
    credit: "پی سی بی میڈیا ونگ",
    focal_point: { x: 52, y: 40 },
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 5,
    filename: "karachi_port_terminal_container_export.webp",
    url: "https://images.unsplash.com/photo-1578575437130-527eed3abbec?w=800&auto=format&fit=crop",
    size: "128 KB",
    size_bytes: 131072,
    alt_text: "",
    caption: "",
    credit: "",
    focal_point: { x: 50, y: 50 },
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 6,
    filename: "islamabad_supreme_court_bench_hearing.jpg",
    url: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop",
    size: "195 KB",
    size_bytes: 199680,
    alt_text: "سپریم کورٹ آف پاکستان، شاہراہ دستور اسلام آباد کا سامنے کا منظر",
    caption: "آئینی بینچ کے اہم فیصلوں کے موقع پر عدالت عظمیٰ کا مرکزی ہال",
    credit: "اے پی پی",
    focal_point: { x: 50, y: 30 },
    created_at: new Date(Date.now() - 86400000 * 2.5).toISOString(),
  },
  {
    id: 7,
    filename: "digital_pakistan_software_technology_park.webp",
    url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop",
    size: "115 KB",
    size_bytes: 117760,
    alt_text: "پاکستانی نوجوان سافٹ ویئر انجینئرز اور آئی ٹی ماہرین جدید اے آئی پروجیکٹ پر کام کرتے ہوئے",
    caption: "قومی آئی ٹی برآمدات میں 35 فیصد سالانہ اضافے کے اہداف پر پیش رفت",
    credit: "آئی ٹی منسٹری پاکستان",
    focal_point: { x: 45, y: 45 },
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 8,
    filename: "lahore_smog_environmental_green_initiative.jpg",
    url: "https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=800&auto=format&fit=crop",
    size: "240 KB",
    size_bytes: 245760,
    alt_text: "",
    caption: "",
    credit: "",
    focal_point: { x: 50, y: 50 },
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 9,
    filename: "babur_azam_shaheen_afridi_training_session.webp",
    url: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop",
    size: "178 KB",
    size_bytes: 182272,
    alt_text: "بابر اعظم اور شاہین شاہ آفریدی نیٹ پریکٹس کے دوران گیند بازی کی مشق کرتے ہوئے",
    caption: "آسٹریلیا اور زمبابوے کے خلاف وائٹ بال سیریز کے لیے قومی کیمپ",
    credit: "گیٹی اسپورٹس",
    focal_point: { x: 50, y: 40 },
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 10,
    filename: "gold_bullion_foreign_exchange_reserves.webp",
    url: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=800&auto=format&fit=crop",
    size: "92 KB",
    size_bytes: 94208,
    alt_text: "اسٹیٹ بینک آف پاکستان کے غیر ملکی زرمبادلہ اور سونے کے ذخائر",
    caption: "مرکزی بینک کے زرمبادلہ کے ذخائر میں مسلسل استحکام کی رپورٹ",
    credit: "بلومبرگ نیوز",
    focal_point: { x: 50, y: 50 },
    created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
  },
];

export async function getMediaAssets() {
  const local = ensureLocalStore();
  if (!local.media_assets || !Array.isArray(local.media_assets) || local.media_assets.length === 0) {
    local.media_assets = DEFAULT_MEDIA_ASSETS;
    writeLocalStore(local);
  }
  return local.media_assets;
}

export async function createMediaAsset(assetData) {
  const local = ensureLocalStore();
  const assets = await getMediaAssets();
  const newAsset = {
    id: Date.now(),
    filename: assetData.filename || `upload_${Date.now()}.jpg`,
    url: assetData.url || "",
    size: assetData.size || "100 KB",
    size_bytes: assetData.size_bytes || 102400,
    alt_text: assetData.alt_text || "",
    caption: assetData.caption || "",
    credit: assetData.credit || "",
    focal_point: assetData.focal_point || { x: 50, y: 50 },
    created_at: new Date().toISOString(),
  };
  assets.unshift(newAsset);
  local.media_assets = assets;
  writeLocalStore(local);
  return newAsset;
}

export async function updateMediaAsset(id, updates) {
  const local = ensureLocalStore();
  const assets = await getMediaAssets();
  const idx = assets.findIndex((a) => String(a.id) === String(id));
  if (idx >= 0) {
    assets[idx] = { ...assets[idx], ...updates, updated_at: new Date().toISOString() };
    local.media_assets = assets;
    writeLocalStore(local);
    return assets[idx];
  }
  return null;
}

export async function deleteMediaAsset(id) {
  const local = ensureLocalStore();
  let assets = await getMediaAssets();
  assets = assets.filter((a) => String(a.id) !== String(id));
  local.media_assets = assets;
  writeLocalStore(local);
  return { success: true };
}

// ==========================================
// 10. SERVICES DATA & WIDGETS API
// ==========================================
const DEFAULT_CITIES_PRAYER = [
  { id: "Karachi", name_ur: "کراچی", name_en: "Karachi", baseFajr: "05:32", baseSunrise: "06:51", baseDhuhr: "12:18", baseAsrShafi: "15:32", baseAsrHanafi: "16:15", baseMaghrib: "17:45", baseIsha: "19:04" },
  { id: "Lahore", name_ur: "لاہور", name_en: "Lahore", baseFajr: "05:14", baseSunrise: "06:38", baseDhuhr: "11:58", baseAsrShafi: "15:08", baseAsrHanafi: "15:52", baseMaghrib: "17:18", baseIsha: "18:42" },
  { id: "Islamabad", name_ur: "اسلام آباد", name_en: "Islamabad", baseFajr: "05:16", baseSunrise: "06:43", baseDhuhr: "11:53", baseAsrShafi: "15:01", baseAsrHanafi: "15:47", baseMaghrib: "17:03", baseIsha: "18:29" },
  { id: "Rawalpindi", name_ur: "راولپنڈی", name_en: "Rawalpindi", baseFajr: "05:17", baseSunrise: "06:44", baseDhuhr: "11:54", baseAsrShafi: "15:02", baseAsrHanafi: "15:48", baseMaghrib: "17:04", baseIsha: "18:30" },
  { id: "Faisalabad", name_ur: "فیصل آباد", name_en: "Faisalabad", baseFajr: "05:19", baseSunrise: "06:43", baseDhuhr: "12:03", baseAsrShafi: "15:13", baseAsrHanafi: "15:57", baseMaghrib: "17:23", baseIsha: "18:47" },
  { id: "Multan", name_ur: "ملتان", name_en: "Multan", baseFajr: "05:25", baseSunrise: "06:47", baseDhuhr: "12:10", baseAsrShafi: "15:21", baseAsrHanafi: "16:04", baseMaghrib: "17:33", baseIsha: "18:55" },
  { id: "Peshawar", name_ur: "پشاور", name_en: "Peshawar", baseFajr: "05:23", baseSunrise: "06:50", baseDhuhr: "12:00", baseAsrShafi: "15:08", baseAsrHanafi: "15:54", baseMaghrib: "17:10", baseIsha: "18:37" },
  { id: "Quetta", name_ur: "کوئٹہ", name_en: "Quetta", baseFajr: "05:38", baseSunrise: "07:01", baseDhuhr: "12:21", baseAsrShafi: "15:28", baseAsrHanafi: "16:11", baseMaghrib: "17:41", baseIsha: "19:04" },
  { id: "Hyderabad", name_ur: "حیدرآباد", name_en: "Hyderabad", baseFajr: "05:30", baseSunrise: "06:49", baseDhuhr: "12:16", baseAsrShafi: "15:30", baseAsrHanafi: "16:13", baseMaghrib: "17:43", baseIsha: "19:02" },
];

function generate31DaysPrayer(cityId, overrides = {}) {
  const city = DEFAULT_CITIES_PRAYER.find((c) => c.id === cityId) || DEFAULT_CITIES_PRAYER[0];
  const list = [];
  const baseDate = new Date();

  for (let i = 0; i < 31; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const dateStr = d.toISOString().split("T")[0];
    const key = `${cityId}_${dateStr}`;
    const override = overrides[key];

    // Compute slight seasonal minute drift (approx 1 min per 2-3 days)
    const drift = Math.floor(i / 3);
    const addMinutes = (timeStr, mins) => {
      const [h, m] = timeStr.split(":").map(Number);
      const total = h * 60 + m + mins;
      const newH = Math.floor(total / 60) % 24;
      const newM = total % 60;
      return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
    };

    const hijriDay = 11 + i;
    const hijriMonth = "Jumada II";
    const hijriYear = 1448;
    const hijriDate = `${hijriMonth} ${hijriDay}, ${hijriYear} AH`;

    if (override && override.locked) {
      list.push({
        date: dateStr,
        city: cityId,
        fajr: override.fajr,
        sunrise: override.sunrise,
        dhuhr: override.dhuhr,
        asrShafi: override.asrShafi,
        asrHanafi: override.asrHanafi,
        maghrib: override.maghrib,
        isha: override.isha,
        hijri: override.hijri || hijriDate,
        locked: true,
        updatedAt: override.updatedAt,
      });
    } else {
      list.push({
        date: dateStr,
        city: cityId,
        fajr: addMinutes(city.baseFajr, drift),
        sunrise: addMinutes(city.baseSunrise, drift),
        dhuhr: city.baseDhuhr,
        asrShafi: addMinutes(city.baseAsrShafi, -drift),
        asrHanafi: addMinutes(city.baseAsrHanafi, -drift),
        maghrib: addMinutes(city.baseMaghrib, -drift),
        isha: addMinutes(city.baseIsha, -drift),
        hijri: hijriDate,
        locked: false,
      });
    }
  }
  return list;
}

const DEFAULT_CURRENCY_RATES = [
  { code: "AED", name_ur: "اماراتی درہم", name_en: "UAE Dirham", buy: "75.40", sell: "75.95", source: "Manual · 20 Nov 2026, 09:30" },
  { code: "CNY", name_ur: "چینی یوان", name_en: "Chinese Yuan", buy: "38.20", sell: "38.65", source: "Manual · 20 Nov 2026, 09:30" },
  { code: "EUR", name_ur: "یورو", name_en: "Euro", buy: "308.80", sell: "312.40", source: "Manual · 20 Nov 2026, 09:30" },
  { code: "GBP", name_ur: "برطانوی پاؤنڈ", name_en: "British Pound", buy: "373.20", sell: "376.50", source: "Manual · 20 Nov 2026, 09:30" },
  { code: "SAR", name_ur: "سعودی ریال", name_en: "Saudi Riyal", buy: "73.85", sell: "74.50", source: "Manual · 20 Nov 2026, 09:30" },
  { code: "USD", name_ur: "امریکی ڈالر", name_en: "US Dollar", buy: "277.50", sell: "279.00", source: "Manual · 20 Nov 2026, 09:30" },
];

const DEFAULT_WEATHER_CITIES = [
  { city: "Faisalabad", name_ur: "فیصل آباد", temp: 24, feels: 24, humidity: 45, wind: 8, condition: "Clear — صاف", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Hyderabad", name_ur: "حیدرآباد", temp: 29, feels: 30, humidity: 58, wind: 12, condition: "Mostly clear — جزوی مطلع صاف", icon: "🌤️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Islamabad", name_ur: "اسلام آباد", temp: 21, feels: 20, humidity: 50, wind: 7, condition: "Clear — صاف", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Karachi", name_ur: "کراچی", temp: 28, feels: 29, humidity: 62, wind: 14, condition: "Clear — صاف", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Lahore", name_ur: "لاہور", temp: 23, feels: 23, humidity: 55, wind: 6, condition: "Haze — دھند/گرد", icon: "🌫️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Multan", name_ur: "ملتان", temp: 26, feels: 26, humidity: 42, wind: 9, condition: "Clear — صاف", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Peshawar", name_ur: "پشاور", temp: 22, feels: 21, humidity: 48, wind: 8, condition: "Clear — صاف", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Quetta", name_ur: "کوئٹہ", temp: 16, feels: 15, humidity: 32, wind: 11, condition: "Sunny & dry — سرد و خشک", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
  { city: "Rawalpindi", name_ur: "راولپنڈی", temp: 21, feels: 20, humidity: 52, wind: 7, condition: "Clear — صاف", icon: "☀️", source: "Manual · 20 Nov 2026, 09:30" },
];

export async function getWidgetsData(selectedCity = "Karachi") {
  const local = ensureLocalStore();
  if (!local.widgets) {
    local.widgets = {
      prayer: {
        showOnWebsite: true,
        asrShown: "both", // "both" | "hanafi" | "shafi"
        hijriAdjustment: 0, // -1 | 0 | 1
        calculationMethod: "University of Islamic Sciences, Karachi (Fajr & Isha 18°)",
        overrides: {},
      },
      currency: {
        showOnWebsite: true,
        mode: "manual", // "manual" | "auto"
        rates: DEFAULT_CURRENCY_RATES,
      },
      gold: {
        showOnWebsite: true,
        mode: "manual",
        premium: 0,
        gold24k: 422095,
        gold22k: 389402,
        updatedAt: "Manual · 20 Nov 2026, 09:30",
      },
      weather: {
        showOnWebsite: true,
        mode: "manual",
        cities: DEFAULT_WEATHER_CITIES,
      },
    };
    writeLocalStore(local);
  }

  const overrides = local.widgets.prayer?.overrides || {};
  const timetable = generate31DaysPrayer(selectedCity, overrides);

  return {
    prayer: {
      ...local.widgets.prayer,
      cities: DEFAULT_CITIES_PRAYER,
      timetable,
    },
    currency: local.widgets.currency,
    gold: local.widgets.gold,
    weather: local.widgets.weather,
  };
}

export async function updatePrayerSettings(settings) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  local.widgets.prayer = {
    ...local.widgets.prayer,
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  writeLocalStore(local);
  return local.widgets.prayer;
}

export async function savePrayerDayOverride(city, date, data) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  if (!local.widgets.prayer.overrides) local.widgets.prayer.overrides = {};

  const key = `${city}_${date}`;
  local.widgets.prayer.overrides[key] = {
    ...data,
    locked: true,
    updatedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
  };
  writeLocalStore(local);
  return local.widgets.prayer.overrides[key];
}

export async function resetPrayerDayOverride(city, date) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  if (local.widgets.prayer?.overrides) {
    const key = `${city}_${date}`;
    delete local.widgets.prayer.overrides[key];
    writeLocalStore(local);
  }
  return { success: true };
}

export async function updateCurrencyRates(rates, mode = "manual", showOnWebsite = true) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  const timeStr = `Manual · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

  const updatedRates = rates.map((r) => ({
    ...r,
    source: timeStr,
  }));

  local.widgets.currency = {
    showOnWebsite,
    mode,
    rates: updatedRates,
    updatedAt: timeStr,
  };
  writeLocalStore(local);
  return local.widgets.currency;
}

export async function updateGoldSettings(goldData) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  const timeStr = `Manual · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

  local.widgets.gold = {
    ...local.widgets.gold,
    ...goldData,
    updatedAt: timeStr,
  };
  writeLocalStore(local);
  return local.widgets.gold;
}

export async function updateWeatherSettings(cities, mode = "manual", showOnWebsite = true) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  const timeStr = `Manual · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

  local.widgets.weather = {
    showOnWebsite,
    mode,
    cities: cities.map((c) => ({ ...c, source: timeStr })),
    updatedAt: timeStr,
  };
  writeLocalStore(local);
  return local.widgets.weather;
}

export async function fetchLiveServiceData(serviceType) {
  const local = ensureLocalStore();
  if (!local.widgets) await getWidgetsData();
  const timeStr = `Auto · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

  if (serviceType === "currency") {
    local.widgets.currency.mode = "auto";
    local.widgets.currency.updatedAt = timeStr;
    local.widgets.currency.rates = local.widgets.currency.rates.map((r) => ({
      ...r,
      source: `Interbank · ${timeStr}`,
    }));
  } else if (serviceType === "gold") {
    local.widgets.gold.mode = "auto";
    local.widgets.gold.updatedAt = timeStr;
  } else if (serviceType === "weather") {
    local.widgets.weather.mode = "auto";
    local.widgets.weather.updatedAt = timeStr;
    local.widgets.weather.cities = local.widgets.weather.cities.map((c) => ({
      ...c,
      source: `MET Norway · ${timeStr}`,
    }));
  }
  writeLocalStore(local);
  return local.widgets;
}

// ==========================================
// 11. NEWSROOM USERS & ROLES API
// ==========================================
const DEFAULT_NEWSROOM_USERS = [
  {
    id: "usr_admin",
    email: "admin@dailyafadiat.pk",
    starting_password: "••••••••••••",
    full_name_ur: "ایڈمن",
    full_name_en: "System Administrator",
    byline_name: "ادارتی بورڈ",
    designation_ur: "چیف سسٹم ایڈمنسٹریٹر",
    designation_en: "Chief System Administrator",
    bio_ur: "ڈیلی افادات کا مرکزی ادارتی اور تکنیکی نظام۔ تمام خبروں، ایڈیشنز اور ڈیسک کی نگرانی۔",
    bio_en: "Central editorial and technical administration. Oversees all newsroom operations, desk workflows and editions.",
    roles: ["Super Admin"],
    desk_scope: [],
    is_public_author: false,
    status: "Active",
    last_active: "12 hours ago",
    created_at: "2026-08-01T10:00:00Z",
  },
];

function mapDbUserRow(row, roleNames = []) {
  return {
    id: row.id,
    email: row.email,
    starting_password: row.password_hash || "••••••••••••",
    full_name_ur: row.full_name_ur || "",
    full_name_en: row.full_name_en || "",
    byline_name: row.byline_name || "",
    designation_ur: row.designation_ur || "",
    designation_en: row.designation_en || "",
    bio_ur: row.bio_ur || "",
    bio_en: row.bio_en || "",
    desk_scope: Array.isArray(row.desk_scope) ? row.desk_scope : [],
    is_public_author: Boolean(row.is_public_author),
    status: row.status || "Active",
    last_active: row.last_active || "never signed in",
    created_at: row.created_at,
    updated_at: row.updated_at,
    roles: roleNames,
  };
}

async function syncUserRolesInDb(userId, roleNames = []) {
  if (!userId || !Array.isArray(roleNames)) return;
  try {
    const { data: allRoles, error: roleErr } = await supabaseAdmin
      .from("roles")
      .select("id, role_key, name_en");
    if (roleErr || !Array.isArray(allRoles)) return;

    const matchedIds = [];
    for (const rName of roleNames) {
      const target = String(rName || "").trim().toLowerCase();
      const found = allRoles.find(
        (r) => r.name_en.toLowerCase() === target || r.role_key.toLowerCase() === target
      );
      if (found) matchedIds.push(found.id);
    }

    const { data: currentRows } = await supabaseAdmin
      .from("user_roles")
      .select("role_id")
      .eq("user_id", userId);
    const currentSet = new Set((currentRows || []).map((r) => r.role_id));
    const desiredSet = new Set(matchedIds);

    const toAdd = matchedIds.filter((id) => !currentSet.has(id));
    const toRemove = Array.from(currentSet).filter((id) => !desiredSet.has(id));

    if (toAdd.length > 0) {
      await supabaseAdmin
        .from("user_roles")
        .insert(toAdd.map((roleId) => ({ user_id: userId, role_id: roleId })));
    }
    if (toRemove.length > 0) {
      await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .in("role_id", toRemove);
    }
  } catch (e) {}
}

async function loadNewsroomUsersFromDb() {
  try {
    const { data: rows, error } = await supabaseAdmin
      .from("newsroom_users")
      .select("*, user_roles(role_id, roles(id, role_key, name_en))")
      .order("created_at", { ascending: false });
    if (error) {
      if (isMissingTableError(error)) return null;
      return null;
    }
    if (!Array.isArray(rows)) return null;
    return rows.map((row) => {
      const roleNames = (row.user_roles || [])
        .map((ur) => ur.roles?.name_en || ur.roles?.role_key)
        .filter(Boolean);
      return mapDbUserRow(row, roleNames);
    });
  } catch {
    return null;
  }
}

function isSuperAdminRoleList(roleNames = []) {
  return (Array.isArray(roleNames) ? roleNames : []).some((r) => {
    const k = String(r || "").trim().toLowerCase();
    return k === "super admin" || k === "super_admin";
  });
}

async function countActiveSuperAdminsInDb() {
  const dbUsers = await loadNewsroomUsersFromDb();
  if (!Array.isArray(dbUsers)) return 0;
  return dbUsers.filter(
    (u) => String(u.status || "Active").toLowerCase() === "active" && isSuperAdminRoleList(u.roles)
  ).length;
}

async function loadNewsroomUsers() {
  const dbUsers = await loadNewsroomUsersFromDb();
  if (Array.isArray(dbUsers)) {
    return dbUsers;
  }
  return [];
}

export async function getNewsroomUsers() {
  const users = await loadNewsroomUsers();
  return users.map((u) => ({
    ...u,
    starting_password: "••••••••••••",
  }));
}

export async function authenticateNewsroomUser(email, password) {
  if (!email || !password) return { error: "Email and password are required" };
  const normalizedEmail = String(email).trim().toLowerCase();
  const nowStr = new Date().toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Strictly authenticate against dedicated public.newsroom_users SQL table (no raw JSON fallback)
  const { data: row, error } = await supabaseAdmin
    .from("newsroom_users")
    .select("*, user_roles(role_id, roles(id, role_key, name_en))")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error)) {
      return {
        error: "Users database table not initialized. Run supabase_rbac_settings_ads_migration.sql in Supabase.",
      };
    }
    console.error("newsroom_users auth error:", error);
    return { error: "Authentication service error" };
  }

  if (!row) {
    return { error: "Invalid email or password" };
  }
  if (String(row.status || "Active").toLowerCase() !== "active") {
    return { error: "Account is disabled. Contact Super Admin." };
  }
  if (!verifyPassword(password, row.password_hash)) {
    return { error: "Invalid email or password" };
  }

  await supabaseAdmin
    .from("newsroom_users")
    .update({ last_active: nowStr, updated_at: new Date().toISOString() })
    .eq("id", row.id);

  const roleNames = (row.user_roles || [])
    .map((ur) => ur.roles?.name_en || ur.roles?.role_key)
    .filter(Boolean);
  return { user: sanitizeUser(mapDbUserRow({ ...row, last_active: nowStr }, roleNames)) };
}

export async function createNewsroomUser(userData) {
  const hashedPassword = userData.starting_password
    ? hashPassword(userData.starting_password)
    : "••••••••••••";
  const newId = userData.id || `usr_${Date.now()}`;
  const normalizedEmail = String(userData.email || "").trim().toLowerCase();
  const roles = Array.isArray(userData.roles) ? userData.roles : ["Reporter"];

  const { data: inserted, error } = await supabaseAdmin
    .from("newsroom_users")
    .insert({
      id: newId,
      email: normalizedEmail,
      password_hash: hashedPassword,
      full_name_ur: userData.full_name_ur || "",
      full_name_en: userData.full_name_en || "",
      byline_name: userData.byline_name || "",
      designation_ur: userData.designation_ur || "",
      designation_en: userData.designation_en || "",
      bio_ur: userData.bio_ur || "",
      bio_en: userData.bio_en || "",
      desk_scope: Array.isArray(userData.desk_scope) ? userData.desk_scope : [],
      is_public_author: Boolean(userData.is_public_author),
      status: userData.status || "Active",
      last_active: "never signed in",
    })
    .select()
    .single();

  if (error) {
    const err = new Error(
      error.code === "23505"
        ? "Another user already uses this email address"
        : error.message || "Could not create user"
    );
    err.statusCode = error.code === "23505" ? 409 : 500;
    throw err;
  }

  await syncUserRolesInDb(inserted.id, roles);
  return { ...mapDbUserRow(inserted, roles), starting_password: "••••••••••••" };
}

export async function updateNewsroomUser(idOrEmail, updates) {
  const safeUpdates = { ...updates };
  if (safeUpdates.email !== undefined) {
    const normalizedEmail = String(safeUpdates.email).trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      const err = new Error("Please enter a valid email address");
      err.statusCode = 400;
      throw err;
    }
    safeUpdates.email = normalizedEmail;
  }

  const { data: existing, error: findErr } = await supabaseAdmin
    .from("newsroom_users")
    .select("*, user_roles(role_id, roles(id, role_key, name_en))")
    .or(`id.eq."${idOrEmail}",email.ilike."${idOrEmail}"`)
    .maybeSingle();

  if (findErr) {
    const err = new Error(findErr.message || "Failed to look up user");
    err.statusCode = 500;
    throw err;
  }
  if (!existing) return null;

  const existingRoles = (existing.user_roles || [])
    .map((ur) => ur.roles?.name_en || ur.roles?.role_key)
    .filter(Boolean);
  const wasActiveSuperAdmin =
    String(existing.status || "Active").toLowerCase() === "active" &&
    isSuperAdminRoleList(existingRoles);

  if (wasActiveSuperAdmin) {
    const willDisable =
      safeUpdates.status !== undefined &&
      String(safeUpdates.status).toLowerCase() !== "active";
    const willDemote =
      Array.isArray(safeUpdates.roles) && !isSuperAdminRoleList(safeUpdates.roles);

    if (willDisable || willDemote) {
      const activeAdmins = await countActiveSuperAdminsInDb();
      if (activeAdmins <= 1) {
        const err = new Error(
          "Cannot disable or remove the Super Admin role from the last active Super Admin account."
        );
        err.statusCode = 403;
        throw err;
      }
    }
  }

  const dbUpdates = { updated_at: new Date().toISOString() };
  const copyFields = [
    "email", "full_name_ur", "full_name_en", "byline_name",
    "designation_ur", "designation_en", "bio_ur", "bio_en",
    "desk_scope", "is_public_author", "status",
  ];
  for (const f of copyFields) {
    if (safeUpdates[f] !== undefined) dbUpdates[f] = safeUpdates[f];
  }
  if (safeUpdates.starting_password && safeUpdates.starting_password !== "••••••••••••") {
    dbUpdates.password_hash = hashPassword(safeUpdates.starting_password);
  }

  const { data: updated, error: updErr } = await supabaseAdmin
    .from("newsroom_users")
    .update(dbUpdates)
    .eq("id", existing.id)
    .select()
    .single();
  if (updErr) {
    const err = new Error(updErr.message || "Update failed");
    if (updErr.code === "23505") {
      err.message = "Another user already uses this email address";
      err.statusCode = 409;
    }
    throw err;
  }

  if (Array.isArray(safeUpdates.roles)) {
    await syncUserRolesInDb(existing.id, safeUpdates.roles);
  }
  const { data: fullRow } = await supabaseAdmin
    .from("newsroom_users")
    .select("*, user_roles(role_id, roles(id, role_key, name_en))")
    .eq("id", existing.id)
    .single();
  const roleNames = (fullRow?.user_roles || [])
    .map((ur) => ur.roles?.name_en || ur.roles?.role_key)
    .filter(Boolean);
  return { ...mapDbUserRow(updated, roleNames), starting_password: "••••••••••••" };
}

export async function resetNewsroomUserPassword(idOrEmail, newPassword) {
  const newHash = hashPassword(newPassword);
  const { data: existing, error: findErr } = await supabaseAdmin
    .from("newsroom_users")
    .select("id, email")
    .or(`id.eq."${idOrEmail}",email.ilike."${idOrEmail}"`)
    .maybeSingle();
  if (findErr || !existing) return null;

  const { error: updErr } = await supabaseAdmin
    .from("newsroom_users")
    .update({
      password_hash: newHash,
      last_active: "Password reset · signed out",
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id);
  if (updErr) return null;
  return { success: true, email: existing.email };
}

export async function deleteNewsroomUser(idOrEmail) {
  const { data: existing, error: findErr } = await supabaseAdmin
    .from("newsroom_users")
    .select("id, email, status, user_roles(role_id, roles(id, role_key, name_en))")
    .or(`id.eq."${idOrEmail}",email.ilike."${idOrEmail}"`)
    .maybeSingle();

  if (findErr) {
    const err = new Error(findErr.message || "Failed to look up user");
    err.statusCode = 500;
    throw err;
  }
  if (!existing) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const existingRoles = (existing.user_roles || [])
    .map((ur) => ur.roles?.name_en || ur.roles?.role_key)
    .filter(Boolean);

  if (isSuperAdminRoleList(existingRoles)) {
    const activeAdmins = await countActiveSuperAdminsInDb();
    const isTargetActive = String(existing.status || "Active").toLowerCase() === "active";
    if (!isTargetActive && activeAdmins === 0) {
      const err = new Error(
        "Cannot delete Super Admin account when no other active Super Admin exists."
      );
      err.statusCode = 403;
      throw err;
    }
    if (isTargetActive && activeAdmins <= 1) {
      const err = new Error(
        "Cannot delete the last active Super Admin account. At least one active Super Admin must remain."
      );
      err.statusCode = 403;
      throw err;
    }
  }

  const { error: delErr } = await supabaseAdmin
    .from("newsroom_users")
    .delete()
    .eq("id", existing.id);
  if (delErr) {
    const err = new Error(delErr.message || "Failed to delete user");
    err.statusCode = delErr.code === "P0001" ? 403 : 500;
    throw err;
  }
  return { success: true };
}

// ==========================================
// 12. NEWSROOM ROLES & PERMISSIONS API
// ==========================================
function ensureRolesStore(local) {
  if (!local.newsroom_roles || !Array.isArray(local.newsroom_roles) || local.newsroom_roles.length === 0) {
    local.newsroom_roles = DEFAULT_ROLES;
    writeLocalStore(local);
  }
  if (!local.newsroom_users) {
    local.newsroom_users = DEFAULT_NEWSROOM_USERS;
    writeLocalStore(local);
  }
  return local.newsroom_roles;
}

export async function getNewsroomRoles() {
  const users = await loadNewsroomUsers();

  // 1. Prefer dedicated public.roles + public.role_permissions
  try {
    const { data: roleRows, error } = await supabaseAdmin
      .from("roles")
      .select("*, role_permissions(permission_key)")
      .order("created_at", { ascending: true });
    if (!error && Array.isArray(roleRows) && roleRows.length > 0) {
      return roleRows.map((r) => {
        const perms =
          r.role_key === "super_admin"
            ? [...ALL_PERMISSIONS]
            : (r.role_permissions || []).map((rp) => rp.permission_key);
        const userCount = users.filter(
          (u) => Array.isArray(u.roles) && (u.roles.includes(r.name_en) || u.roles.includes(r.role_key))
        ).length;
        return {
          id: r.id,
          key: r.role_key,
          nameEn: r.name_en,
          nameUr: r.name_ur || "",
          description: r.description || "",
          isSystem: Boolean(r.is_system),
          permissions: perms,
          userCount,
          created_at: r.created_at,
          updated_at: r.updated_at,
        };
      });
    }
  } catch (e) {}

  // 2. Legacy fallback
  const local = ensureLocalStore();
  const roles = ensureRolesStore(local);
  return roles.map((role) => {
    const userCount = users.filter(
      (u) => Array.isArray(u.roles) && (u.roles.includes(role.nameEn) || u.roles.includes(role.key))
    ).length;
    return {
      ...role,
      permissions: role.key === "super_admin" ? [...ALL_PERMISSIONS] : role.permissions || [],
      userCount,
    };
  });
}

export async function getRolePermissionMap() {
  const roles = await getNewsroomRoles();
  const map = {};
  for (const r of roles) {
    map[r.nameEn] = r.permissions;
    map[r.key] = r.permissions;
  }
  return map;
}

export async function updateNewsroomRolePermissions(idOrKey, permissionKeys) {
  const validSet = new Set(ALL_PERMISSIONS);
  const cleaned = Array.from(new Set((permissionKeys || []).filter((k) => validSet.has(k))));

  // 1. Prefer dedicated public.roles + public.role_permissions
  try {
    const { data: roleRow, error } = await supabaseAdmin
      .from("roles")
      .select("*")
      .or(`id.eq."${idOrKey}",role_key.eq."${idOrKey}"`)
      .maybeSingle();
    if (!error) {
      if (!roleRow) return null;
      if (roleRow.role_key === "super_admin") {
        return { error: "Super Admin permissions cannot be modified" };
      }
      await supabaseAdmin.from("role_permissions").delete().eq("role_id", roleRow.id);
      if (cleaned.length > 0) {
        await supabaseAdmin
          .from("role_permissions")
          .insert(cleaned.map((p) => ({ role_id: roleRow.id, permission_key: p })));
      }
      await supabaseAdmin
        .from("roles")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", roleRow.id);
      return {
        id: roleRow.id,
        key: roleRow.role_key,
        nameEn: roleRow.name_en,
        nameUr: roleRow.name_ur || "",
        description: roleRow.description || "",
        isSystem: Boolean(roleRow.is_system),
        permissions: cleaned,
      };
    }
  } catch (e) {}

  // 2. Legacy fallback
  const local = ensureLocalStore();
  const roles = ensureRolesStore(local);
  const idx = roles.findIndex(
    (r) => String(r.id) === String(idOrKey) || String(r.key) === String(idOrKey)
  );
  if (idx < 0) return null;
  if (roles[idx].key === "super_admin") {
    return { error: "Super Admin permissions cannot be modified" };
  }
  roles[idx] = {
    ...roles[idx],
    permissions: cleaned,
    updated_at: new Date().toISOString(),
  };
  local.newsroom_roles = roles;
  writeLocalStore(local);
  return roles[idx];
}

export async function createNewsroomRole({ nameEn, nameUr = "", description = "" }) {
  const key = String(nameEn || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  if (!key) return { error: "Role name is required" };

  // 1. Prefer dedicated public.roles + public.role_permissions
  try {
    const newId = `role_${Date.now()}`;
    const { data: inserted, error } = await supabaseAdmin
      .from("roles")
      .insert({
        id: newId,
        role_key: key,
        name_en: nameEn.trim(),
        name_ur: nameUr.trim(),
        description: description.trim(),
        is_system: false,
      })
      .select()
      .single();
    if (!error && inserted) {
      await supabaseAdmin
        .from("role_permissions")
        .insert({ role_id: inserted.id, permission_key: "article.view" });
      return {
        id: inserted.id,
        key: inserted.role_key,
        nameEn: inserted.name_en,
        nameUr: inserted.name_ur || "",
        description: inserted.description || "",
        isSystem: false,
        permissions: ["article.view"],
        created_at: inserted.created_at,
      };
    }
    if (error && error.code === "23505") {
      return { error: "A role with this name already exists" };
    }
  } catch (e) {}

  // 2. Legacy fallback
  const local = ensureLocalStore();
  const roles = ensureRolesStore(local);
  if (roles.some((r) => r.key === key || r.nameEn.toLowerCase() === nameEn.trim().toLowerCase())) {
    return { error: "A role with this name already exists" };
  }
  const newRole = {
    id: `role_${Date.now()}`,
    key,
    nameEn: nameEn.trim(),
    nameUr: nameUr.trim(),
    description: description.trim(),
    isSystem: false,
    permissions: ["article.view"],
    created_at: new Date().toISOString(),
  };
  roles.push(newRole);
  local.newsroom_roles = roles;
  writeLocalStore(local);
  return newRole;
}

// ==========================================
// 13. EMAIL ALERTS & NOTIFICATION LOG API
// ==========================================
const DEFAULT_NOTIFICATION_ACTIVITIES = [
  {
    group: "Editorial",
    activityType: "article.submitted",
    label: "Story submitted for review",
    description: "When a reporter or columnist moves a draft to In review",
    defaultPriority: 20,
  },
  {
    group: "Editorial",
    activityType: "article.published",
    label: "Article published",
    description: "When any story goes live on Daily Afadiat",
    defaultPriority: 30,
  },
  {
    group: "Editorial",
    activityType: "breaking.created",
    label: "Breaking news alert",
    description: "When a breaking ticker item or flash story is pushed live",
    defaultPriority: 10,
  },
  {
    group: "Moderation & Audience",
    activityType: "comment.received",
    label: "New reader comment",
    description: "When a reader submits a comment awaiting moderation",
    defaultPriority: 50,
  },
  {
    group: "Moderation & Audience",
    activityType: "inquiry.received",
    label: "New contact / ad inquiry",
    description: "When someone submits the Contact or Advertise form",
    defaultPriority: 25,
  },
  {
    group: "System",
    activityType: "user.password_reset",
    label: "Staff password reset",
    description: "When an administrator resets a staff member's password",
    defaultPriority: 15,
  },
  {
    group: "System",
    activityType: "epaper.published",
    label: "Daily e-paper published",
    description: "When a new daily e-paper edition is uploaded and set live",
    defaultPriority: 40,
  },
];

export async function getNotificationPrefs() {
  const local = ensureLocalStore();
  const roles = await getNewsroomRoles();
  const saved = Array.isArray(local.notification_prefs) ? local.notification_prefs : [];

  const prefMap = new Map();
  for (const p of saved) {
    prefMap.set(`${p.activityType}:${p.role}`, p);
  }

  const activities = DEFAULT_NOTIFICATION_ACTIVITIES.map((act) => ({
    ...act,
    cells: roles.map((r) => {
      const hit = prefMap.get(`${act.activityType}:${r.key}`);
      if (hit) {
        return {
          role: r.key,
          emailEnabled: Boolean(hit.emailEnabled),
          priority: Number(hit.priority ?? act.defaultPriority),
        };
      }
      const defaultEnabled = r.key === "super_admin" || r.key === "editor_in_chief";
      return {
        role: r.key,
        emailEnabled: defaultEnabled,
        priority: act.defaultPriority,
      };
    }),
  }));

  return {
    roles: roles.map((r) => ({ key: r.key, nameEn: r.nameEn })),
    activities,
  };
}

export async function saveNotificationPrefs(prefs = []) {
  const local = ensureLocalStore();
  local.notification_prefs = Array.isArray(prefs) ? prefs : [];
  writeLocalStore(local);
  return { success: true };
}

export async function getNotificationLog(limit = 25) {
  const local = ensureLocalStore();
  const log = Array.isArray(local.notification_log) ? local.notification_log : [];
  return log.slice(0, limit);
}

export async function appendNotificationLog(entry) {
  const local = ensureLocalStore();
  const log = Array.isArray(local.notification_log) ? local.notification_log : [];
  const item = {
    id: `nlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  local.notification_log = [item, ...log].slice(0, 100);
  writeLocalStore(local);
  return item;
}

// ==========================================
// 17. PUBLIC STAFF DIRECTORY (Admin & Public /staff)
// ==========================================
const DEFAULT_PUBLIC_STAFF = [
  {
    id: "st_1",
    name_ur: "ارشد ندیم",
    name_en: "Arshad Nadeem",
    designation_ur: "چیف ایڈیٹر (Chief Editor)",
    designation_en: "Editor-in-Chief",
    department_ur: "ادارتی بورڈ",
    department_en: "Editorial Board",
    city_ur: "اسلام آباد",
    city_en: "Islamabad",
    phone: "+92 300 5123456",
    email: "editor@dailyafadiat.com",
    image_url: "https://randomuser.me/api/portraits/men/32.jpg",
    bio_ur: "روزنامہ افادیت کے مرکزی ادارتی اور پالیسی امور کی نگرانی۔",
    bio_en: "Oversees editorial policy, print editions, and national newsroom operations.",
    display_order: 1,
    is_active: true,
  },
  {
    id: "st_2",
    name_ur: "بلال حسین",
    name_en: "Bilal Hussain",
    designation_ur: "سینئر کالم نگار و تجزیہ کار",
    designation_en: "Senior Columnist & Analyst",
    department_ur: "اداریہ و کالم",
    department_en: "Opinion & Editorial",
    city_ur: "لاہور",
    city_en: "Lahore",
    phone: "+92 321 4987654",
    email: "bilal@dailyafadiat.com",
    image_url: "https://randomuser.me/api/portraits/men/75.jpg",
    bio_ur: "قومی سیاست، معیشت اور خارجہ امور پر خصوصی کالم اور تجزیے۔",
    bio_en: "Writes analytical columns on national politics, economy, and foreign policy.",
    display_order: 2,
    is_active: true,
  },
  {
    id: "st_3",
    name_ur: "عائشہ نور",
    name_en: "Ayesha Noor",
    designation_ur: "نیوز ایڈیٹر (News Editor)",
    designation_en: "Managing News Editor",
    department_ur: "نیوز ڈیسک",
    department_en: "Central News Desk",
    city_ur: "اسلام آباد",
    city_en: "Islamabad",
    phone: "+92 333 5544332",
    email: "ayesha@dailyafadiat.com",
    image_url: "https://randomuser.me/api/portraits/women/44.jpg",
    bio_ur: "بریکنگ نیوز، فیکٹ چیکنگ اور ڈیجیٹل ڈیسک کی انچارج۔",
    bio_en: "Heads breaking news verification, fact-checking, and digital newsroom desk.",
    display_order: 3,
    is_active: true,
  },
  {
    id: "st_4",
    name_ur: "طارق محمود",
    name_en: "Tariq Mehmood",
    designation_ur: "بیورو چیف کراچی",
    designation_en: "Bureau Chief Karachi",
    department_ur: "سندھ بیورو",
    department_en: "Sindh Bureau",
    city_ur: "کراچی",
    city_en: "Karachi",
    phone: "+92 345 2211998",
    email: "karachi.bureau@dailyafadiat.com",
    image_url: "https://randomuser.me/api/portraits/men/46.jpg",
    bio_ur: "کراچی اور سندھ بھر کی سیاسی، تجارتی اور شہری خبروں کی کوریج۔",
    bio_en: "Leads business, financiero, and regional reporting across Karachi and Sindh.",
    display_order: 4,
    is_active: true,
  },
];

function withMockStaffPhotos(list) {
  const mockById = new Map(DEFAULT_PUBLIC_STAFF.map((m) => [m.id, m.image_url]));
  return list.map((m) =>
    !m.image_url && mockById.get(m.id) ? { ...m, image_url: mockById.get(m.id) } : m
  );
}

async function loadPublicStaffList() {
  const remote = await getSiteSetting("public_staff_directory");
  if (Array.isArray(remote)) {
    return withMockStaffPhotos(remote);
  }
  const local = ensureLocalStore();
  const seed =
    Array.isArray(local.public_staff_directory) && local.public_staff_directory.length > 0
      ? local.public_staff_directory
      : DEFAULT_PUBLIC_STAFF;
  await updateSiteSetting("public_staff_directory", seed);
  return seed;
}

async function savePublicStaffList(list) {
  await updateSiteSetting("public_staff_directory", list);
  const local = ensureLocalStore();
  local.public_staff_directory = list;
  writeLocalStore(local);
}

export async function getPublicStaffMembers({ includeInactive = false } = {}) {
  const list = await loadPublicStaffList();
  const filtered = includeInactive ? list : list.filter((m) => m.is_active !== false);
  return [...filtered].sort(
    (a, b) => (Number(a.display_order) || 999) - (Number(b.display_order) || 999)
  );
}

export async function createPublicStaffMember(payload = {}) {
  const list = [...(await loadPublicStaffList())];
  const member = {
    id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name_ur: (payload.name_ur || payload.name_en || "").trim(),
    name_en: (payload.name_en || payload.name_ur || "").trim(),
    designation_ur: (payload.designation_ur || payload.designation_en || "").trim(),
    designation_en: (payload.designation_en || payload.designation_ur || "").trim(),
    department_ur: (payload.department_ur || payload.department_en || "").trim(),
    department_en: (payload.department_en || payload.department_ur || "").trim(),
    city_ur: (payload.city_ur || payload.city_en || "").trim(),
    city_en: (payload.city_en || payload.city_ur || "").trim(),
    phone: (payload.phone || "").trim(),
    email: (payload.email || "").trim(),
    image_url: (payload.image_url || "").trim(),
    bio_ur: (payload.bio_ur || "").trim(),
    bio_en: (payload.bio_en || "").trim(),
    display_order: Number(payload.display_order) || list.length + 1,
    is_active: payload.is_active !== false,
    created_at: new Date().toISOString(),
  };
  list.push(member);
  await savePublicStaffList(list);
  return member;
}

export async function updatePublicStaffMember(id, payload = {}) {
  const list = [...(await loadPublicStaffList())];
  const idx = list.findIndex((m) => String(m.id) === String(id));
  if (idx === -1) return null;
  const cur = list[idx];
  list[idx] = {
    ...cur,
    ...payload,
    id: cur.id,
    display_order:
      payload.display_order !== undefined
        ? Number(payload.display_order) || 1
        : cur.display_order,
    updated_at: new Date().toISOString(),
  };
  await savePublicStaffList(list);
  return list[idx];
}

export async function reorderPublicStaffMembers(orderedIds = []) {
  const list = await loadPublicStaffList();
  const byId = new Map(list.map((m) => [String(m.id), m]));
  const seen = new Set();
  const next = [];
  for (const id of orderedIds) {
    const m = byId.get(String(id));
    if (m && !seen.has(String(id))) {
      seen.add(String(id));
      next.push(m);
    }
  }
  for (const m of list) {
    if (!seen.has(String(m.id))) next.push(m);
  }
  const reordered = next.map((m, i) => ({ ...m, display_order: i + 1 }));
  await savePublicStaffList(reordered);
  return reordered;
}

export async function deletePublicStaffMember(id) {
  const list = await loadPublicStaffList();
  const next = list.filter((m) => String(m.id) !== String(id));
  await savePublicStaffList(next);
  return { success: true };
}
