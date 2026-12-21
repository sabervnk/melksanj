import { depositFromYield, depositFromComparable, marketRange } from './deposit-valuation.mjs';
import { siteLink } from './site-links.mjs';
import { loadContent, localized, applyTheme } from './content.mjs';
import { tehranReference, renewalReference, tehranFee, renewalChanges } from './guidance.mjs';
import { groupedInput, caretAt, separator } from './number-input.mjs';
import { tehranDay } from './tariff.mjs';
import { MILLION, PERCENT, LIMIT, normalize, money, percentage, divide, monthlyFromFull, fullFromMonthly, equivalent, growthPercent, renew, commission, scenario } from './math.mjs';

const $ = id => document.getElementById(id);
const saleQuoteDefaults = {quoteKind:'reference', quoteScope:'side', quotePercent:'', quoteAmount:'', verifiedFee:''};
const initial = {
  lang: 'fa', theme: 'light', tab: 'convert', saved: [],
  convert: { full: '', share: 50, deposit: '', rent: '', anchor: 'share', rate: '30000' },
  renewal: { mode: 'target', apply: 'both', deposit: '', rent: '', increase: '', newDeposit: '', newRent: '', rate: '30000' },
  fee: { mode: 'simple', type: 'lease', simpleVersion: true, referenceDefault: true, saleQuote:saleQuoteDefaults, quoteKind: 'reference', quoteScope: 'side', quoteBasis: 'rent', quotePercent: '', quoteAmount: '', verifiedFee: '', value: '', factor: '', vat: '', cap: '', tariffs: {}, quote: 'total', price: '', deposit: '', rent: '', custom: '', rate: '30000', tehran: {}, incoming: null, imported: false },
  valuation: { priceMode:'total', evidence:'similar', marketValue:'', area:'', meterPrice:'', yield:'', rate:'30000', offers: [
    { price:'', deposit:'', rent:'', adjustment:'' }, { price:'', deposit:'', rent:'', adjustment:'' }, { price:'', deposit:'', rent:'', adjustment:'' }
  ] },
  compare: { rate: '30000', months: '12', offers: [{ deposit: '', rent: '', fee: '' }, { deposit: '', rent: '', fee: '' }] }
};
const previewMode = window.parent !== window && new URLSearchParams(location.search).has('preview');
const key = 'melksanj-v1';
let stored;
try { if (!previewMode) stored = JSON.parse(localStorage.getItem(key)); } catch {}
const state = structuredClone(initial);
if (stored && typeof stored === 'object') {
  for (const group of ['convert', 'renewal', 'fee', 'compare', 'valuation']) {
    if (stored[group] && typeof stored[group] === 'object') Object.assign(state[group], stored[group]);
  }
  for (const name of ['lang', 'theme', 'tab']) if (typeof stored[name] === 'string') state[name] = stored[name];
  if (Array.isArray(stored.saved)) state.saved = stored.saved.slice(0, 12);
}
if (!Array.isArray(state.valuation.offers) || state.valuation.offers.length !== 3 ||
    state.valuation.offers.some(item => !item || typeof item !== 'object')) state.valuation.offers = structuredClone(initial.valuation.offers);
if (!['total','meter'].includes(state.valuation.priceMode)) state.valuation.priceMode = 'total';
if (!['similar','yield'].includes(state.valuation.evidence)) state.valuation.evidence = 'similar';
// Old county records stay in local storage. Require freshly confirmed values for rates previously filled by that feature.
if (state.fee.loadedRate) Object.assign(state.fee, { factor:'', cap:'', loadedRate:null });
const savedConversion = state.convert;
if (savedConversion.mode === 'reverse') {
  Object.assign(savedConversion, {full:'', deposit:savedConversion.reverseDeposit ?? '', rent:savedConversion.reverseRent ?? ''});
}
delete savedConversion.mode;
delete savedConversion.reverseDeposit;
delete savedConversion.reverseRent;
const modes = { renewal: ['target', 'actual'], fee: ['simple', 'tehran', 'official', 'estimate'] };
for (const [group, values] of Object.entries(modes)) if (!values.includes(state[group].mode)) state[group].mode = initial[group].mode;
if (stored?.fee?.simpleVersion !== true) state.fee.mode = 'simple';
state.fee.simpleVersion = true;
state.fee.saleQuote = {...saleQuoteDefaults, ...state.fee.saleQuote};
if (!['reference', 'percent', 'amount'].includes(state.fee.saleQuote.quoteKind) ||
    (!stored?.fee?.referenceDefault && state.fee.saleQuote.quoteKind === 'percent' && !state.fee.saleQuote.quotePercent)) {
  state.fee.saleQuote.quoteKind = 'reference';
}
if (!['reference', 'third', 'half', 'percent', 'amount'].includes(state.fee.quoteKind)) state.fee.quoteKind = 'reference';
if (!['both', 'deposit', 'rent'].includes(state.renewal.apply)) state.renewal.apply = 'both';
if (!state.fee.tariffs || typeof state.fee.tariffs !== 'object') state.fee.tariffs = {};
if (state.fee.type === 'full') {
  state.fee.type = 'lease';
  state.fee.rent = '0';
}
if (!state.fee.tariffs.lease && state.fee.tariffs.full) state.fee.tariffs.lease = state.fee.tariffs.full;
delete state.fee.tariffs.full;
if (!['sale', 'lease'].includes(state.fee.type)) state.fee.type = initial.fee.type;
if (!Array.isArray(state.compare.offers) || state.compare.offers.length < 2 || state.compare.offers.length > 3 || state.compare.offers.some(item => !item || typeof item !== 'object')) state.compare.offers = structuredClone(initial.compare.offers);
if (!['convert', 'renewal', 'fee', 'compare', 'valuation'].includes(state.tab)) state.tab = initial.tab;
let storageAvailable = true;
function persist() {
  if (previewMode) return;
  try { localStorage.setItem(key, JSON.stringify(state)); storageAvailable = true; }
  catch { storageAvailable = false; }
}
let content = {};
const raw = (fa, en) => localized(content, state.lang, fa, en);
const t = (fa, en) => {
  const value = raw(fa, en);
  return value === (state.lang === 'en' ? en : fa) ? value : escape(value);
};
const locale = () => state.lang === 'en' ? 'en-US' : 'fa-IR';
const numberFormats = new Map();
function formats() {
  const language = locale();
  if (!numberFormats.has(language)) {
    numberFormats.set(language, {
      number: new Intl.NumberFormat(language),
      percent: new Intl.NumberFormat(language, { maximumFractionDigits: 4 })
    });
  }
  return numberFormats.get(language);
}
const number = value => formats().number.format(value);
const unit = () => t('تومان', 'toman');
const amount = value => `${number(value)} ${unit()}`;
const percent = value => `${formats().percent.format(Number(value) / 10_000)}٪`.replace('٪', t('٪', '%'));
const signed = value => `${value > 0n ? '+' : ''}${amount(value)}`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const destination = id => siteLink(content, id);
const copyright = () => t('© ملک‌سنج · همهٔ حقوق محفوظ است.', '© Melksanj · All rights reserved.');
if (!state.fee.tehran || typeof state.fee.tehran !== 'object') state.fee.tehran = {};
const paths = {
  warning: '<path d="M10.3 4.9 2.5 18a1.8 1.8 0 0 0 1.6 2.7h15.8a1.8 1.8 0 0 0 1.6-2.7L13.7 4.9a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01"/>',
  input: '<path d="M12 20h9M16.5 3.5l4 4L8 20l-5 1 1-5 12.5-12.5Z"/>',
  arrows: '<path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/>',
  down: '<path d="M12 5v14m-6-6 6 6 6-6"/>',
  equal: '<path d="M5 9h14M5 15h14"/>',
  up: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  renew: '<path d="M20 9a8 8 0 0 0-14-3L3 9m0-5v5h5m-4 6a8 8 0 0 0 14 3l3-3m-5 0h5v5"/>',
  bill: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm4 5h6m-6 4h6m-6 4h3"/>',
  compare: '<path d="M4 20V9m5 11V4m6 16v-7m5 7V7M2 20h20"/>',
  history: '<path d="M3 12a9 9 0 1 1 3 6.7M3 12V6m0 6h6m3-5v5l3 2"/>',
  moon: '<path d="M20.6 15A8.5 8.5 0 0 1 9 3.4 8.6 8.6 0 1 0 20.6 15Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-7 4h.01m3 0h.01m3 0h.01m-6 4h.01m3 0h.01m3 0h.01" stroke-width="2.4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 5V4H4v12h1"/>',
  save: '<path d="M6 4h12v16l-6-4-6 4V4Z"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  house: '<path d="M3 11.5 12 4l9 7.5M6 10v10h12V10m-8 10v-5h4v5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>'
};
const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${paths[name]}</svg>`;
const tabs = () => ({
  valuation: [t('برآورد رهن ملک','Estimate full deposit'), 'house'],
  convert: [t('تبدیل رهن و اجاره', 'Convert rent & deposit'), 'arrows'],
  renewal: [t('تمدید قرارداد', 'Renewal'), 'renew'],
  fee: [t('کمیسیون بنگاه', 'Agent fees'), 'bill'],
  compare: [t('مقایسه پیشنهادها', 'Compare offers'), 'compare']
});
const btn = (action, label, kind = 'quiet', image = '') => `<button type="button" class="${kind}" data-action="${action}">${image ? icon(image) : ''}${label}</button>`;
const group = (setting, title, entries, active) => `<div class="segment" role="group" aria-label="${title}">${entries.map(([value,label]) => `<button type="button" data-set="${setting}" data-value="${value}" aria-pressed="${active === value}">${label}</button>`).join('')}</div>`;
const hint = (name, message = '') => `<small class="fieldNote" id="hint-${name}">${message}</small>`;
const examples = {
  full:'1000000000', deposit:'500000000', rent:'15000000',
  newDeposit:'600000000', newRent:'18000000', increase:'20', rate:'30000', value:'100000000',
  factor:'5', cap:'4000000', vat:'10', price:'5000000000', custom:'0.5', months:'12', fee:'5000000'
};
function formatted(raw, kind) {
  return groupedInput(raw ?? '', kind, state.lang !== 'en');
}
function field(name, label, value, options = {}) {
  const { kind = 'money', suffix = unit(), example, help = '' } = options;
  const sampleValue = example ?? examples[name.split('-').at(-1)];
  const placeholder = t('مثلاً ', 'e.g. ') + formatted(sampleValue, kind);
  return `<label class="field" for="in-${name}"><span class="label" id="label-${name}">${label}</span>
  <span class="fieldBox"><input type="text" id="in-${name}" aria-labelledby="label-${name}" dir="ltr" inputmode="${kind === 'decimal' ? 'decimal' : 'numeric'}" maxlength="32" autocomplete="off" spellcheck="false" aria-describedby="hint-${name}${help ? ' help-'+name : ''}" data-field="${name}" data-kind="${kind}" value="${escape(formatted(value, kind))}" placeholder="${escape(placeholder)}"><span class="unit">${suffix}</span></span>${help ? `<small class="fieldNote" id="help-${name}">${help}</small>` : ''}${hint(name)}</label>`;
}
function select(name, label, entries, value) {
  return `<label class="field" for="in-${name}"><span class="label">${label}</span><span class="fieldBox selectBox"><select id="in-${name}" data-select="${name}">${entries.map(([id,text]) => `<option value="${id}" ${value === id ? 'selected' : ''}>${text}</option>`).join('')}</select></span></label>`;
}
const rateField = value => `<div class="rateLine"><details id="rateDetails"><summary id="rateSummary"></summary>${field('rate', t('اجارهٔ ماهانه به‌ازای هر یک میلیون تومان رهن', 'Monthly rent per one million toman of deposit'), value)}<p class="help">${t('نرخ تبدیل را مطابق توافق یا پیشنهاد وارد کنید.', 'Enter the conversion rate used in your offer or agreement.')}</p></details></div>`;
const intro = (title, message) => `<div class="inlineGuide"><strong>${title}</strong><p>${message}</p></div>`;
function step(isResult, image) {
  // Keep the existing CMS keys so published translations remain available.
  const title = isResult ? t('۳. نتیجه و خروجی','3. Review and export') : t('۲. مبلغ‌ها را وارد کنید','2. Enter your amounts');
  const label = title.replace(/^\s*[0-9۰-۹٠-٩]+\.\s+/u, '');
  return `<div class="step"><span class="tile">${icon(image)}</span><span>${label}</span></div>`;
}
const reset = () => btn('reset',t('پاک کردن فرم','Clear form'),'quiet reset', 'renew');
const warningsPanel = () => '<div id="warnings" class="warnings" aria-live="polite"></div>';
const card = (title, description, contents, wide = false) => `<article class="card glass ${wide ? 'wide' : ''}"><div class="stageBar">${step(false,'input')}${reset()}</div><div class="cardHead"><div><h2>${title}</h2><p>${description}</p></div></div>${contents}<div id="error" class="notice" role="status"></div><button type="button" class="quiet jumpResult" data-action="jump-result">${icon('calc')}${t('دیدن نتیجه','See result')}</button></article>`;
const resultActions = () => `<div class="resultActions resultToolbar">
  <div class="resultDownloads" role="group" aria-label="${t('دریافت فایل','Download result')}">
    ${btn('export-png', t('دانلود عکس', 'Download PNG'), 'button exportButton', 'download')}
    ${btn('export-pdf', t('دانلود PDF', 'Download PDF'), 'quiet exportButton', 'bill')}
  </div>
  <div class="resultSaves" role="group" aria-label="${t('نگه‌داشتن نتیجه','Keep result')}">
    ${btn('save', t('ذخیره نتیجه', 'Save result'), 'quiet', 'save')}
    ${btn('copy', t('کپی نتیجه', 'Copy result'), 'quiet', 'copy')}
  </div>
</div>`;
const panel = () => `<aside class="card glass result resultStage" aria-labelledby="result-heading"><div class="stageBar">${step(true,'calc')}</div><div class="resultTitle"><h2 id="result-heading" tabindex="-1">${t('نتیجهٔ محاسبه', 'Calculation result')}</h2></div>${warningsPanel()}<div id="result" aria-live="polite"></div>${resultActions()}</aside>`;
const metric = (label, value, main = false) => `<div class="${main ? 'resultMain' : 'figure'}"><span class="amountLabel">${label}</span><strong dir="auto">${number(value)}</strong><small>${unit()}</small></div>`;
const row = (label, text) => `<div class="row"><span>${label}</span><b dir="auto">${text}</b></div>`;
let report = null;

function frame() {
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'fa';
  document.documentElement.dir = state.lang === 'en' ? 'ltr' : 'rtl';
  document.documentElement.dataset.theme = state.theme === 'dark' ? 'dark' : 'light';
  applyTheme(content);
  document.title = raw('ملک‌سنج | محاسبه‌گر رهن و اجاره', 'Melksanj | Deposit and rent calculator');
  $('skip').textContent = raw('رفتن به محتوای اصلی', 'Skip to content');
  $('top').innerHTML = `<a class="brand" href="${escape(destination('home'))}" aria-label="${t('ملک‌سنج', 'Melksanj')}"><img src="mark.svg" alt=""><span><strong>${t('ملک‌سنج', 'Melksanj')}</strong><small>${t('محاسبه‌گر املاک', 'Property calculator')}</small></span></a>
  <div class="actions">
  <button class="topAction" data-action="history" aria-label="${t('سوابق محاسبه', 'Saved calculations')}">${icon('history')}<span class="actionText">${t('سوابق', 'History')}</span></button>
  <button class="topAction" data-action="language" aria-label="${t('نمایش به انگلیسی','Show in Persian')}">${t('EN', 'فارسی')}</button>
  <button class="topAction iconOnly" data-action="theme" aria-label="${state.theme === 'dark' ? t('حالت روشن', 'Light theme') : t('حالت تاریک', 'Dark theme')}">${icon(state.theme === 'dark' ? 'sun' : 'moon')}</button></div>`;
  $('heroCopy').innerHTML = `<span class="heroTag">${icon('calc')}${t('محاسبه‌گر قراردادهای ملکی', 'Property contract calculator')}</span>
  <h1>${t('رهن و اجاره،', 'Deposit and rent,')}<span>${t('با حساب روشن.', 'with clear numbers.')}</span></h1>
  <p>${t('یک کار را از دکمه‌های زیر انتخاب کنید. مبلغ‌ها را وارد کنید و همان لحظه نتیجه را ببینید.', 'Choose what you want to calculate below. The result updates as you enter amounts.')}</p>`;
  $('nav').setAttribute('aria-label', raw('محاسبه‌گرها', 'Calculators'));
  $('nav').innerHTML = Object.entries(tabs()).map(([id,[label,image]]) => `<button type="button" data-tab="${id}" aria-pressed="${state.tab === id}" aria-controls="workspace">${icon(image)}<span>${label}</span></button>`).join('');
  const backToTop = $('backToTop');
  const backLabel = raw('بازگشت به بالای صفحه', 'Back to top');
  backToTop.setAttribute('aria-label', backLabel);
  backToTop.title = backLabel;
  backToTop.innerHTML = icon('up');
  $('guide').innerHTML = `<details><summary>${t('روش محاسبه و منابع', 'Method and sources')}</summary>
  <p>${t('ارزش معادل رهن از جمع مبلغ رهن و معادل رهنِ اجارهٔ ماهانه به‌دست می‌آید. نرخ پیش‌فرضِ تبدیل ۳۰٬۰۰۰ تومان به‌ازای هر یک میلیون تومان رهن است و می‌توان آن را تغییر داد. مبالغ نهایی به نزدیک‌ترین تومان گرد می‌شوند.', 'Full-deposit equivalent adds the deposit to the deposit value of monthly rent. The editable example conversion rate is 30,000 toman per one million toman of deposit. Final amounts are rounded to the nearest toman.')}</p>
  <p>${t('برای قراردادهای مشمول آیین‌نامه، ارزش معاملاتی موضوع مادهٔ ۶۴، ضریب مصوب و سقف تعرفه را برای شهرستان و نوع قرارداد از مرجع مربوط بگیرید.', 'For contracts covered by the regulation, obtain the Article 64 transactional value, approved coefficient, and applicable cap for the county and contract type.')}</p>
  <p><a href="${escape(destination('regulation'))}" target="_blank" rel="noopener noreferrer">${t('متن آیین‌نامهٔ تعیین تعرفهٔ دلالان معاملات املاک', 'Read the regulation on real-estate brokerage fees')}</a></p></details>`;
  const credit = t('طراحی شده با ❤️ توسط صابر برای مردم ایران', 'Designed with ❤️ by Saber for the people of Iran')
    .replace(/❤\uFE0F?/u, '<span class="footHeart">❤️</span>');
  $('footer').innerHTML = `
    <div class="footCredits"><a href="${escape(destination('designer'))}">${credit}</a></div>
    <p>${t('واحد تمام مبالغ تومان است. سوابق در همین مرورگر می‌مانند.', 'All amounts are in toman. History stays in this browser.')}</p>
    <details id="privacy">
      <summary>${t('حریم خصوصی و داده‌های مرورگر','Privacy and browser data')}</summary>
      <p>${t('محاسبهٔ رهن، اجاره و کمیسیون در مرورگر انجام می‌شود. مبالغ، سناریوهای ذخیره‌شده و تنظیمات در همین مرورگر نگهداری می‌شوند. خروجی‌هایی که دانلود می‌کنید در اختیار خودتان است.', 'Rent, deposit and fee calculations run in your browser. Amounts, saved scenarios and preferences are stored in this browser. You control the exports you download.')}</p>
      <p>${t('تعرفه و سقف کمیسیون را با مرجع همان محل و نوع قرارداد بررسی کنید. مبلغ محاسبه‌شده بر پایهٔ ورودی‌ها و فرض‌های نمایش‌داده‌شده است.', 'Check commission rates and caps with the relevant authority for the location and contract type. Results reflect the inputs and assumptions shown on the page.')}</p>
      <button type="button" class="chip" data-clear-browser>${t('پاک‌کردن داده‌های ملک‌سنج از مرورگر','Clear Melksanj browser data')}</button>
    </details>
    <small class="copyright">${copyright()}</small>`;
}
const depositLabel = () => t('پول پیش (رهن)', 'Deposit');
const rentLabel = () => t('اجارهٔ ماهانه', 'Monthly rent');
const fullLabel = () => t('ارزش رهن کامل', 'Full-deposit value');
const pctOpts = () => ({kind:'decimal', suffix:t('درصد','%')});
const sample = () => btn('sample', t('بارگذاری نمونه', 'Load example'), 'chip');
function renderConvert() {
  const s = state.convert;
  return card(t('تبدیل رهن و اجاره', 'Convert deposit and rent'),
    t('رهن کامل یا مبلغ‌های پیشنهادی را وارد کنید و ترکیب دلخواهتان را بسازید.', 'Enter a full deposit or the offered amounts, then adjust the split.'),
    `<div class="stack">
      ${intro(t('از کجا شروع کنم؟','How do I start?'),t('اگر رهن کامل را می‌دانید، همان را وارد کنید. برای محاسبه از روی پیشنهاد، از فیلدهای پول پیش و اجاره شروع کنید. مبلغی که در پیشنهاد وجود ندارد، صفر در نظر گرفته می‌شود.','Enter the full deposit if you know it. For an offer, start with the deposit and rent fields. An omitted amount is treated as zero.'))}
      ${field('full',fullLabel(),s.full,{help:t('مبلغ معادل قرارداد با اجارهٔ ماهانهٔ صفر.','The equivalent contract amount with no monthly rent.')})}
      <div class="fields">${field('deposit',depositLabel(),s.deposit)}${field('rent',rentLabel(),s.rent)}</div>
      <div class="sliderBox"><div class="labelLine"><label for="share">${t('سهم رهن از ارزش کل قرارداد','Deposit share of the total value')}</label><span id="shareText"></span></div>
      <input id="share" type="range" min="0" max="100" step="1" value="${escape(s.share)}" dir="ltr" disabled>
      <div class="rangeEnds" dir="ltr"><span>${t('تمام اجاره', 'All rent')}</span><span>${t('تمام رهن', 'All deposit')}</span></div></div>
      <p class="help">${t('نرخ تبدیل پیش‌فرض نمونه است. نرخ توافق‌شده را در تنظیمات زیر وارد کنید.','The default is an example. Enter your agreed conversion rate below.')}</p>
    </div>` + rateField(s.rate)) + panel();
}
function leaseRegistration() {
  return `<aside class="tariffSources">
    <span class="sourceEmblem">${icon('bill')}</span>
    <div><h3>${t('ثبت قرارداد اجاره','Register a lease')}</h3>
    <p>${t('برای ثبت رایگان قرارداد اجاره و دریافت کد رهگیری، به سامانهٔ خودنویس وزارت راه و شهرسازی بروید.','Use the Ministry of Roads and Urban Development’s Khodnevis portal to register a lease for free and get a tracking code.')}</p>
    <div class="tariffLinks"><a href="${escape(destination('selfService'))}" target="_blank" rel="noopener noreferrer">${t('ورود به سامانهٔ خودنویس','Open Khodnevis')} ↗</a></div></div>
  </aside>`;
}
function renderRenewal() {
  const s = state.renewal;
  const target = s.mode === 'target';
  return card(t('محاسبهٔ تمدید قرارداد', 'Calculate contract renewal'), t('مبلغ تمدید را از روی درصد پیشنهادی حساب کنید یا ببینید پیشنهاد جدید چند درصد فرق دارد.', 'Calculate renewal from a proposed percentage or see how much the new offer changes the total.'),
    group('mode',t('روش تمدید','Renewal method'),[['target',t('درصد تغییر را می‌دانم','I know the percentage')],['actual',t('مبلغ‌های جدید را می‌دانم','I know the new amounts')]],s.mode) +
    `<div class="stack"><div><div class="labelLine"><span>${t('قرارداد فعلی', 'Current contract')}</span>${sample()}</div><div class="fields">${field('deposit',depositLabel(),s.deposit)}${field('rent',rentLabel(),s.rent)}</div></div>
    ${target ? `<div>${field('increase',t('درصد تغییر ارزش کل قرارداد','Change in total contract value'),s.increase,pctOpts())}<p class="help">${t('درصد روی مجموع ارزش پول پیش و اجاره اعمال می‌شود. برای کاهش، درصد منفی مثل ۱۰− وارد کنید.', 'The percentage applies to the combined value of the deposit and rent. Enter a negative percentage, such as −10, for a decrease.')}</p></div>
    <div><span class="label">${t('اعمال تغییر روی','Apply change to')}</span>${group('apply',t('اعمال تغییر روی','Apply change to'),[['both',t('رهن و اجاره','Both')],['deposit',t('فقط رهن','Deposit only')],['rent',t('فقط اجاره','Rent only')]],s.apply)}</div>` :
    `<div><span class="label">${t('قرارداد جدید','New contract')}</span><div class="fields">${field('newDeposit',depositLabel(),s.newDeposit)}${field('newRent',rentLabel(),s.newRent)}</div></div>`}</div>` + leaseRegistration() + rateField(s.rate)) + panel();
}
function tariffSources() {
  return `<section class="tariffSources">
    <span class="sourceEmblem">${icon('bill')}</span>
    <div><h3>${t('ضریب مصوب را از کجا بگیرم؟','Where can I get the approved tariff?')}</h3>
    <p>${t('برای شهرستان و نوع قرارداد خود، نرخنامهٔ معتبر را از اتحادیهٔ مشاوران املاک یا ادارهٔ صمت محل بگیرید. ضریب، سقف و تاریخ اعتبار را بررسی کنید. در قراردادهای مشمول، مبلغ ثبت‌شده در سامانه ملاک بررسی است.','Request the tariff for your county and transaction type from the local real-estate union or industry and trade office. Check the coefficient, cap and effective dates. For covered transactions, verify the fee recorded in the registration system.')}</p>
    <div class="tariffLinks">
      <a href="${escape(destination('registry'))}" target="_blank" rel="noopener noreferrer">${t('درگاه رسمی کاتب','Official Kateb portal')} ↗</a>
      <a href="${escape(destination('regulation'))}" target="_blank" rel="noopener noreferrer">${t('مادهٔ ۷ آیین‌نامه و مبنای تعرفه','Article 7 and the tariff basis')} ↗</a>
    </div></div>
  </section>`;
}
function feeAmounts(s) {
  if (s.type === 'sale') return field('price',t('قیمت خرید یا فروش ملک','Agreed sale price'),s.price);
  return renderLeaseAmounts(s,t('برای رهن کامل، اجاره را صفر بگذارید.','For a full-deposit lease, enter zero rent.'));
}
function renderLeaseAmounts(s, help) {
  return `<div class="stack">
    ${s.imported ? `<small class="carryNote">${t('مبالغ از تبدیل رهن و اجاره وارد شده‌اند.','Amounts were filled from the rent and deposit converter.')}</small>` : ''}
    <div class="fields">${field('deposit',depositLabel(),s.deposit)}${field('rent',rentLabel(),s.rent,{help})}</div>
  </div>`;
}
function feeLeaseAmounts(s) {
  return {
    deposit:readMoney('deposit',s.deposit,!blank(s.rent)),
    rent:readMoney('rent',s.rent,!blank(s.deposit))
  };
}
function renderTehranFee(s) {
  const offer = s.tehran;
  const source = `<a href="${escape(destination('tehran'))}" target="_blank" rel="noopener noreferrer">${t('متن نرخنامهٔ مرجع تهران · ۱۳۹۹','Tehran reference schedule · 1399')}</a>`;
  const fields = s.type === 'sale' ? [['sale',t('درصد از ارزش معاملاتی','Percentage of transactional value')]] :
    [['deposit',t('درصد از پول پیش','Percentage of deposit')],['rent',t('درصد از اجارهٔ یک ماه','Percentage of one month’s rent')]];
  const summary = s.type === 'sale' ? t('۰٫۲۵٪ ارزش معاملاتی ملک برای هر طرف', '0.25% of the property’s transactional value per party') :
    t('۰٫۵٪ پول پیش و ۲۵٪ اجارهٔ یک ماه برای هر طرف', '0.5% of the deposit plus 25% of one month’s rent per party');
  return `<div class="stack">${s.type === 'sale' ?
    field('tehran-value',t('ارزش معاملاتی ملک','Property transactional value'),offer.value ?? '',{example:'100000000',help:t('ارزش معاملاتی را از مرجع مربوط وارد کنید.','Enter the transactional value from the relevant authority.')}) : feeAmounts(s)}
    <div class="reference"><strong>${t('نمونهٔ محاسبه با نرخنامهٔ پیشین تهران','Example using the earlier Tehran tariff')}</strong><p>${summary}</p><p class="help">${t('برای معاملهٔ فعلی، اعتبار نرخ و سقف را از مرجع محل بررسی کنید.','Confirm the current fee and cap with the local authority for your transaction.')}</p>${source}</div></div>
    <details id="tehranDetails" class="inlineDetails"><summary>${t('دیدن یا تغییر درصدها، سقف و مالیات','View or change rates, cap and VAT')}</summary>
    <div class="stack"><div class="fields">${fields.map(([name,label])=>field('tehran-'+name,label,offer[name] ?? tehranReference[name],{...pctOpts(),example:tehranReference[name]})).join('')}
      ${field('tehran-cap',t('سقف کمیسیون هر دو طرف، پیش از مالیات','Fee cap for both parties before VAT'),offer.cap ?? '',{example:'4000000'})}
      ${field('tehran-vat',t('درصد مالیات','VAT percentage'),offer.vat ?? tehranReference.vat,{...pctOpts(),example:tehranReference.vat,help:t('مقدار پیش‌فرض ۱۰٪ است. مبلغ نهایی را با صورتحساب بنگاه بررسی کنید.','The default is 10%. Check your agency invoice.')} )}</div>${btn('reset-tehran',t('برگرداندن نرخ‌های پیش‌فرض','Restore default rates'),'quiet','renew')}</div></details>`;
}
function renderFeeQuote(s, sale, transactionalValue) {
  const prefix = sale ? 'sale-' : '';
  const reference = s.quoteKind === 'reference';
  const choice = select(prefix+'quoteKind',t('بنگاه چطور مبلغ را گفته؟','How did the agent quote the fee?'),[
    ['reference',t('تعرفهٔ ثبت‌شده یا برآورد مرجع (پیش‌فرض)','Registered fee or reference estimate (default)')],
    ...(sale ? [] : [
      ['third',t('یک‌سوم اجاره','One third of the rent')],
      ['half',t('نصف اجاره (۵۰٪)','Half the rent (50%)')]
    ]),
    ['percent',t('درصد دلخواه','Enter a percentage')],
    ['amount',t('مبلغ مشخص به تومان','Enter an amount in toman')]
  ],s.quoteKind);
  const scope = select(prefix+'quoteScope',t('این مبلغ یا درصد برای کیست؟','Who is this quote for?'),[
    ['side',t('فقط سهم من','My share only')],['total',t('مجموع هر دو طرف','Both parties together')]
  ],s.quoteScope);
  const basis = sale ? '' : select('quoteBasis',t('درصد یا کسر روی کدام اجاره حساب شود؟','Which rent should the quote use?'),[
    ['rent',t('اجارهٔ ماهانه؛ برای رهن کامل، اجارهٔ معادل','Monthly rent; equivalent rent for deposit-only leases')],
    ['equivalent',t('اجارهٔ معادل با تبدیل پول پیش','Equivalent rent including the deposit')]
  ],s.quoteBasis);
  return `<section class="valuationBlock stack">
    <h3>${t('بنگاه چقدر از شما خواسته؟','What did the agent ask you to pay?')}</h3>
    ${choice}
    ${reference ? `<p class="help">${sale ?
      t('بدون مبلغ ثبت‌شده، نمونهٔ تهران ۱۳۹۹ برای هر طرف ۰٫۲۵٪ ارزش معاملاتی است.','Without a registered fee, the 1399 Tehran example uses 0.25% of the transactional value per party.') :
      t('بدون مبلغ ثبت‌شده، نمونهٔ تهران ۱۳۹۹ برای هر طرف ۰٫۵٪ پول پیش + ۲۵٪ اجارهٔ یک ماه است.','Without a registered fee, the 1399 Tehran example adds 0.5% of the deposit and 25% of one month’s rent per party.')} <a href="${escape(destination('tehran'))}" target="_blank" rel="noopener noreferrer">${t('منبع نرخنامه','Tariff source')}</a></p>` : ''}
    ${scope}
    ${reference ? (sale ? field('tehran-value',t('ارزش معاملاتی برای برآورد مرجع','Transactional value for the reference estimate'),transactionalValue,{example:'100000000'}) : '') : `
      ${s.quoteKind === 'amount' ? field(prefix+'quoteAmount',t('مبلغ پیشنهادی بنگاه، پیش از مالیات','Agent’s quoted amount before tax'),s.quoteAmount,{example:'3000000'}) : basis}
      ${s.quoteKind === 'percent' ? field(prefix+'quotePercent',t('درصدی که بنگاه گفته','Agent’s quoted percentage'),s.quotePercent,{...pctOpts(),example:sale?'0.25':'25'}) : ''}
    `}
    ${field(prefix+'verifiedFee',t('مبلغ تعرفهٔ رسمی قرارداد، اختیاری','Official fee amount for this contract (optional)'),s.verifiedFee,{example:'2500000',help:t('اگر از سامانهٔ ثبت قرارداد یا اتحادیه مبلغ معتبر دارید، آن را برای همان طرف یا طرف‌ها و پیش از مالیات وارد کنید.','If you have a verified amount from the registry or local union, enter it before tax for the same party or parties.')})}
  </section>`;
}
function renderSimpleFee(s) {
  const sale = s.type === 'sale';
  return `<div class="stack">
    ${sale ? (s.saleQuote.quoteKind === 'reference' ? '' : feeAmounts(s)) : renderLeaseAmounts(s,t('اگر فقط رهن یا فقط اجاره دارید، کادر دیگر را خالی بگذارید.','For a deposit-only or rent-only contract, leave the other box blank.'))}
    ${renderFeeQuote(sale ? s.saleQuote : s, sale, s.tehran.value ?? '')}
    ${sale ? '' : rateField(s.rate)}
    <div class="reference">
      <strong>${t('تعرفهٔ رسمی را از کجا بپرسم؟','Where can I confirm the official fee?')}</strong>
      <p>${sale ?
        t('برای مبلغ رسمی از بنگاه صورتحساب و مبلغ ثبت‌شدهٔ همین معامله را بخواهید یا از اتحادیهٔ محل بپرسید. قیمت خرید و فروش به‌تنهایی تعرفهٔ رسمی را مشخص نمی‌کند.','Ask the agent for an invoice and the registered fee for this sale, or check with the local union. The sale price alone does not determine the official fee.') :
        t('از بنگاه مبلغ ثبت‌شده برای همین قرارداد و صورتحساب بخواهید، یا از اتحادیهٔ محل بپرسید. تعرفهٔ رسمی با مبلغ اجاره به‌تنهایی مشخص نمی‌شود.','Ask the agent for the registered amount and an invoice for this contract, or check with the local union. Rent alone does not determine the official fee.')}</p>
      <div class="tariffLinks">
        <a href="${escape(destination('registry'))}" target="_blank" rel="noopener noreferrer">${t('درگاه رسمی کاتب','Official Kateb portal')} ↗</a>
        <a href="${escape(destination('regulation'))}" target="_blank" rel="noopener noreferrer">${t('آیین‌نامهٔ تعرفهٔ املاک','Real-estate fee regulation')} ↗</a>
      </div>
    </div>
    ${sale ? '' : leaseRegistration()}
  </div>`;
}
function renderFee() {
  const s = state.fee;
  const simple = s.mode === 'simple';
  const sale = s.type === 'sale';
  return card(t('کمیسیون بنگاه چقدر می‌شود؟','How much is the agent fee?'),
    simple && sale ? t('تعرفهٔ ثبت‌شده را ببینید یا پیشنهاد بنگاه را بررسی کنید.','View the registered fee or check the agent’s quote.') :
    simple ? t('پول پیش و اجاره را وارد کنید. اگر بنگاه مبلغ یا درصدی گفته، همان را برای بررسی اضافه کنید.','Enter your deposit and rent. If the agent gave you an amount or a percentage, add it to check the quote.') :
      t('ببینید هر طرف معامله با احتساب مالیات چقدر می‌پردازد.', 'See what each party would pay including tax.'),
    group('type',t('نوع معامله','Transaction type'),[['sale',t('خرید و فروش','Sale')],['lease',t('قرارداد اجاره','Rental contract')]],s.type) +
    (simple ? renderSimpleFee(s) : '') + `<details id="feeAdvanced" class="inlineDetails" ${simple ? '' : 'open'}>
      <summary>${t('محاسبه تخصصی کمیسیون','Advanced fee calculation')}</summary>
      <div class="stack feeAdvancedBody">
        ${group('mode',t('روش محاسبهٔ کمیسیون','How to calculate the fee'),[
          ['simple',t('محاسبهٔ ساده','Simple calculation')],['official',t('با ضریب استعلام‌شده','Use a confirmed coefficient')],
          ['tehran',t('نمونهٔ تهران','Tehran example')],['estimate',t('برآورد دستی معامله','Manual transaction estimate')]
        ],s.mode)}
        ${simple ? '' : renderExpertFee(s)}
      </div>
    </details>`) + panel();
}
function renderExpertFee(s) {
  const official = s.mode === 'official';
  return tariffSources() + (s.type === 'sale' ? '' : leaseRegistration()) + (s.mode === 'tehran' ? renderTehranFee(s) : `<div class="stack">${official ?
      `
      ${s.type === 'lease' ? feeAmounts(s) + `<p class="help">${t('مبالغ قرارداد برای ارجاع نمایش داده می‌شوند. مبنای کمیسیون در این روش، ارزش معاملاتی ملک و ضریب استعلام‌شده است.','Contract amounts are shown for reference. This method uses the property transactional value and confirmed coefficient.')}</p>` : ''}
      ${field('value',t('ارزش معاملاتی ملک','Property transactional value'),s.value,{help:t('مبلغی که ادارهٔ مالیات برای ملک تعیین می‌کند (مادهٔ ۶۴). آن را از مرجع مربوط بگیرید. قیمت توافقی خرید را اینجا وارد نکنید.','The tax authority’s Article 64 value. Obtain it from the relevant authority. Enter it here instead of the agreed sale price.')})}
      <div class="fields">${field('factor',t('درصد مصوب کمیسیون','Approved fee percentage'),s.factor,{...pctOpts(),help:t('ضریب نرخنامه برای مجموع دو طرف را به درصد وارد کنید. اگر ضریب به‌صورت عدد اعشاری اعلام شده، ابتدا آن را در ۱۰۰ ضرب کنید.','Enter the combined coefficient as a percentage. If the tariff gives a decimal multiplier, multiply it by 100.')})}
      ${field('cap',t('حداکثر کمیسیون دو طرف','Maximum fee for both parties'),s.cap,{help:t('اگر نرخنامه سقف تعیین کرده، مبلغ آن را وارد کنید.','Enter the maximum if the tariff specifies one.')})}</div>` :
      `${intro(t('این بخش چه کمکی می‌کند؟','What is this for?'),t('اگر بنگاه به شما درصدی گفته، آن را وارد کنید تا مبلغ تقریبی را ببینید. برای بررسی تعرفه، حالت «با ضریب استعلام‌شده» را انتخاب کنید.','Enter the percentage quoted by the agent to see an estimate. Use the confirmed-coefficient option to check the tariff.'))}
       ${feeAmounts(s)}${s.type === 'sale' ? '' : `<p class="help">${t('در این برآورد، پول پیش به اجاره تبدیل می‌شود و درصد روی مجموع اجارهٔ ماهانه اعمال می‌شود.','This estimate applies the percentage to monthly rent after converting the deposit to its monthly equivalent.')}</p>`}
       <div class="fields">${field('custom',t('درصد پیشنهادی بنگاه','Quoted fee percentage'),s.custom,pctOpts())}${select('quote',t('بنگاه این درصد را برای چه کسی گفته؟','Who does this percentage apply to?'),[['total',t('مجموع دو طرف','Both parties combined')],['side',t('هر طرف جداگانه','Each party separately')]],s.quote)}</div>`}
    ${field('vat',t('نرخ مالیات بر ارزش افزوده','VAT rate'),s.vat,{...pctOpts(),help:t('نرخ معتبر را از صورتحساب یا مرجع مربوط بگیرید. اگر مالیات اعمال نمی‌شود، صفر وارد کنید.','Use the applicable rate from the invoice or relevant authority. Enter zero if no tax applies.')})}</div>` +
    (!official && s.type !== 'sale' ? rateField(s.rate) : ''));
}
function renderValuation() {
  const s = state.valuation;
  const sqm = t('متر مربع','m²');
  const price = group('priceMode',t('روش ورود ارزش ملک','Property value input'),[
    ['total',t('ارزش کل ملک','Total property value')],['meter',t('متراژ × قیمت هر متر','Area × price per m²')]
  ],s.priceMode) + (s.priceMode === 'total' ?
    field('marketValue',t('ارزش روز ملک','Current market value'),s.marketValue,{example:'6000000000'}) :
    `<div class="fields">
      ${field('area',t('متراژ مفید','Usable area'),s.area,{kind:'decimal',suffix:sqm,example:'85.5'})}
      ${field('meterPrice',t('قیمت بازار هر متر مربع','Market price per m²'),s.meterPrice,{example:'80000000'})}
    </div>`);
  const evidence = group('evidence',t('مبنای برآورد','Estimation basis'),[
    ['similar',t('قراردادهای قابل‌مقایسه','Comparable leases')],['yield',t('بازدهی سالانهٔ محله','Local annual yield')]
  ],s.evidence) + (s.evidence === 'yield' ?
    field('yield',t('بازدهی ناخالص سالانهٔ اجاره','Gross annual rental yield'),s.yield,{...pctOpts(),example:'5',
      help:t('درصد را از داده‌های معتبر محله بگیرید. بازدهی ناخالص یعنی اجارهٔ معادل یک سال تقسیم بر ارزش روز ملک.','Use a reliable local figure. Gross yield is one year of equivalent rent divided by the property’s market value.')}) :
    `<p class="help">${t('تا سه قرارداد نزدیک به ملک خود وارد کنید. برای هر نمونه، ارزش روز همان ملک و دست‌کم یکی از مبلغ‌های پول پیش یا اجاره را وارد کنید.','Add up to three nearby comparable leases. For each, enter that property’s market value and at least one of the deposit or rent amounts.')}</p>
    ${s.offers.map((offer,i)=>`<section class="valuationOffer">
      <h4>${t('ملک مشابه','Comparable property')} ${number(i+1)}</h4>
      ${field(`offer-${i}-price`,t('ارزش روز ملک مشابه','Comparable market value'),offer.price,{example:'6000000000'})}
      <div class="fields">
        ${field(`offer-${i}-deposit`,depositLabel(),offer.deposit)}
        ${field(`offer-${i}-rent`,rentLabel(),offer.rent)}
      </div>
      <details class="inlineDetails"><summary>${t('تعدیل اختلاف کیفیت و شرایط','Adjust for quality and terms')}</summary>
        ${field(`offer-${i}-adjustment`,t('تعدیل برآورد برای ملک شما','Adjustment for your property'),offer.adjustment,
          {...pctOpts(),example:'0',help:t('اختیاری. فقط با شواهد بازار وارد کنید؛ مثبت برای ملک شما که اجاره‌پذیری بالاتری دارد، منفی برای پایین‌تر. متراژ و ارزش ملک را دوباره در تعدیل حساب نکنید.','Optional. Use market evidence: positive when your property commands more rent, negative when it commands less. Avoid double-counting area or value.')})}
      </details>
    </section>`).join('')}`);
  return card(t('ارزش ملک من چقدر رهن می‌دهد؟','What full deposit does this property support?'),
    t('یک برآورد قابل‌مقایسه برای مذاکره، با فرض‌ها و داده‌هایی که خودت وارد می‌کنی.','Build a negotiation estimate from market evidence and your own assumptions.'),
    `<div class="valuationStack">
      <section class="valuationBlock"><h3>${t('ارزش ملک شما','Your property value')}</h3>${price}</section>
      <section class="valuationBlock"><h3>${t('شواهد بازار','Market evidence')}</h3>${evidence}</section>
      <section class="valuationBlock"><h3>${t('نرخ تبدیل توافقی','Agreed conversion rate')}</h3>
        ${field('rate',rateLabel(),s.rate,{help:t('نرخ ماهانه برای تبدیل هر یک میلیون تومان پول پیش به اجاره. مقدار اولیه صرفاً نمونه و قابل‌تغییر است.','Monthly rent equivalent for one million toman of deposit. The initial value is an editable example.')})}
      </section>
      <details class="valuationMethod">
        <summary>${t('چطور نمونهٔ بهتر انتخاب کنم؟','How do I choose better comparables?')}</summary>
        <p>${t('قراردادهای تازه و ترجیحاً قطعیِ همان محله را انتخاب کنید. متراژ، سن و وضعیت بنا، طبقه، آسانسور و پارکینگ، دسترسی به خدمات و مدت و شرایط قرارداد را مقایسه کنید. قیمت آگهی ممکن است با معاملهٔ نهایی فرق داشته باشد.','Prefer recent, completed leases in the same neighborhood. Compare size, age and condition, floor, lift and parking, local services, and lease terms. Asking prices can differ from signed deals.')}</p>
        <div class="tariffLinks"><a href="${escape(destination('rentLaw'))}" target="_blank" rel="noopener noreferrer">${t('مادهٔ ۸ قانون بازار اجاره','Rental market law, Article 8')} ↗</a>
        <a href="${escape(destination('marketMethod'))}" target="_blank" rel="noopener noreferrer">${t('روش ارزیابی مقایسه‌ای RICS','RICS comparable evidence standard')} ↗</a></div>
      </details>
    </div>`) + panel();
}

function amenityFields() {
  const yesNo = [['yes',t('دارد','Yes')],['no',t('ندارد','No')]];
  const zones = [['inside',t('داخل محدوده','Inside')],['outside',t('خارج از محدوده','Outside')]];
  const orientation = [['north',t('شمالی','North-facing')],['south',t('جنوبی','South-facing')]];
  return [
    { key:'parking', label:t('تعداد پارکینگ','Parking spaces'), max:99 },
    { key:'parkingType', label:t('نوع پارکینگ','Parking arrangement'), options:[
      ['independent',t('مستقل','Independent')],['tandem',t('مزاحم','Tandem')],['mixed',t('مستقل و مزاحم','Independent and tandem')]
    ] },
    { key:'storage', label:t('انباری','Storage room'), options:yesNo },
    { key:'lift', label:t('آسانسور','Elevator'), options:[
      ['none',t('ندارد','No')],['passenger',t('نفربر','Passenger')],['freight',t('باربر','Freight')],['both',t('نفربر و باربر','Passenger and freight')]
    ] },
    { key:'balcony', label:t('بالکن','Balcony'), options:yesNo },
    { key:'building', label:t('جهت ساختمان','Building orientation'), options:orientation },
    { key:'unit', label:t('جهت واحد','Unit orientation'), options:[
      ...orientation,['east',t('شرقی','East-facing')],['west',t('غربی','West-facing')],['dual',t('دوبر','Dual aspect')]
    ] },
    { key:'age', label:t('سن بنا (سال)','Building age (years)'), max:999 },
    { key:'renovated', label:t('بازسازی‌شده','Renovated'), options:yesNo },
    { key:'traffic', label:t('طرح ترافیک اصلی','Main traffic zone'), options:zones },
    { key:'air', label:t('طرح کنترل آلودگی هوا','Air pollution control zone'), options:zones }
  ];
}

function offerAmenities(offer, index) {
  const amenities = offer.amenities ?? {};
  const inputs = amenityFields().map(({ key, label, max, options }) => {
    const attributes = `id="amenity-${index}-${key}" data-amenity="${key}" data-offer="${index}"`;
    const current = amenities[key] ?? '';
    const control = options ? `<select ${attributes}>
      <option value="">${t('نامشخص','Unspecified')}</option>
      ${options.map(([value,text])=>`<option value="${value}" ${current === value ? 'selected' : ''}>${text}</option>`).join('')}
    </select>` : `<input ${attributes} type="text" inputmode="numeric" maxlength="${String(max).length}"
      value="${escape(current)}" placeholder="—">`;
    return `<label class="amenityField"><span>${label}</span>${control}</label>`;
  }).join('');
  return `<details class="offerAmenities">
    <summary>${icon('house')}<strong>${t('مشخصات و امکانات ملک','Property details and amenities')}</strong><small>${t('اختیاری','Optional')}</small></summary>
    <p class="help">${t('برای مقایسهٔ امکانات، هر موردی را که می‌دانید تکمیل کنید. هزینه‌ها جداگانه محاسبه می‌شوند.','Fill in the details you know to compare amenities. Costs are calculated separately.')}</p>
    <div class="amenityFields">${inputs}</div>
    <label class="amenityField amenityNotes"><span>${t('یادداشت ملک','Property notes')}</span>
      <textarea id="amenity-${index}-notes" data-amenity="notes" data-offer="${index}" maxlength="180"
        placeholder="${t('مثلاً طبقهٔ سوم، نور خوب، نزدیک مترو','e.g. Third floor, good light, near metro')}">${escape(amenities.notes ?? '')}</textarea>
    </label>
  </details>`;
}

function amenityRows(offer) {
  const amenities = offer.amenities ?? {};
  const entries = [];
  for (const { key, label, max, options } of amenityFields()) {
    const input = amenities[key];
    if (!input || (key === 'parkingType' && money(amenities.parking) === 0n)) continue;
    if (options) {
      const text = options.find(([value]) => value === input)?.[1];
      if (text) entries.push([label,text]);
    } else {
      const count = money(input);
      if (count !== null && count <= BigInt(max)) entries.push([label,number(count)]);
    }
  }
  if (typeof amenities.notes === 'string' && amenities.notes.trim()) {
    entries.push([t('یادداشت ملک','Property notes'),amenities.notes.trim().slice(0,180),true]);
  }
  return entries;
}

function renderCompare() {
  const s = state.compare;
  return card(t('مقایسهٔ پیشنهادهای اجاره','Compare rental offers'), t('برای هر خانه، پول پیش و اجاره را بنویسید. ببینید کدام گزینه در کل قرارداد به‌صرفه‌تر است.', 'Enter the deposit and rent for each home to see which costs less over the lease.'),
    `<div class="compareSettings">
      <div><h3>${t('تنظیمات مشترک','Shared settings')}</h3><p class="help">${t('برای همهٔ پیشنهادها اعمال می‌شود.','Applies to all offers.')}</p></div>
      <div class="fields">${field('months',t('مدت قرارداد','Contract term'),s.months,{kind:'int',suffix:t('ماه','months')})}${field('rate',t('اجارهٔ هر یک میلیون تومان رهن','Rent per million of deposit'),s.rate)}</div>
    </div>
    <div class="compareSectionHead"><h3>${t('پیشنهادهای اجاره','Rental offers')}</h3>
      <div class="resultActions">${sample()}${s.offers.length < 3 ? btn('add-offer',t('افزودن پیشنهاد','Add offer'),'quiet','plus') : ''}</div>
    </div>
    <div class="scenarios">${s.offers.map((offer,i)=>`<section class="scenario" aria-labelledby="offer-${i}">
      <div class="scenarioHead"><h4 id="offer-${i}">${t('پیشنهاد','Offer')} ${number(i+1)}</h4>${i === 2 ? btn('remove-offer',t('حذف پیشنهاد سوم','Remove third offer')) : ''}</div>
      <div class="stack">${field(`offer-${i}-deposit`,depositLabel(),offer.deposit)}${field(`offer-${i}-rent`,rentLabel(),offer.rent)}${field(`offer-${i}-fee`,t('هزینهٔ یک‌باره','One-time fees'),offer.fee,{help:t('اختیاری، مثل سهم شما از کمیسیون بنگاه.','Optional, such as your share of the agent fee.'),example:i===0?'5000000':'6000000'})}</div>
      ${offerAmenities(offer,i)}
    </section>`).join('')}</div>`, true) +
    `<article class="card glass wide compareResult resultStage"><div class="stageBar">${step(true,'calc')}</div><div class="compareSectionHead">
      <div class="resultTitle"><h2 id="result-heading" tabindex="-1">${t('نتیجهٔ مقایسه','Comparison result')}</h2></div>
    </div>${warningsPanel()}<div id="result" aria-live="polite"></div>${resultActions()}</article>`;
}
const views = { valuation:renderValuation, convert: renderConvert, renewal: renderRenewal, fee: renderFee, compare: renderCompare };
let lastResultHtml;
function render(keepRate = false) {
  const keepAdvanced = $('feeAdvanced')?.open;
  $('workspace').classList.toggle('compareWorkspace', state.tab === 'compare');
  $('workspace').innerHTML = views[state.tab]();
  lastResultHtml = undefined;
  if (keepRate && $('rateDetails')) $('rateDetails').open = true;
  if (keepAdvanced && $('feeAdvanced')) $('feeAdvanced').open = true;
  $('nav').querySelectorAll('[data-tab]').forEach(button => button.setAttribute('aria-pressed', button.dataset.tab === state.tab));
  calculate();
}

let issue = '';
const warnings = new Map();
function warn(title, message, source = '') {
  warnings.set(title,{message,source});
}
function warningMarkup() {
  return [...warnings].map(([title,{message,source}])=>`<div class="warning">${icon('warning')}<div><strong>${title}</strong><p>${message}</p>${source ? `<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">${t('دیدن منبع و شرایط','See source and conditions')}</a>` : ''}</div></div>`).join('');
}
function flag(name, message) {
  const input = $('in-' + name);
  if (input) input.setAttribute('aria-invalid', 'true');
  const caption = $('hint-' + name);
  if (caption) caption.textContent = message;
  issue ||= message;
  return null;
}
const blank = raw => normalize(raw ?? '') === '';
const invalidMoney = () => t('یک مبلغ صحیح و غیرمنفی تا ۱۵ رقم وارد کنید.', 'Enter a non-negative whole amount of up to 15 digits.');
function readMoney(name, raw, optional = false) {
  if (blank(raw)) return optional ? 0n : null;
  return money(raw) ?? flag(name, invalidMoney());
}
function readRate(raw) {
  const value = money(raw);
  if (value === null || value === 0n || value > MILLION) return flag('rate', t('نرخ تبدیل باید بین ۱ و ۱٬۰۰۰٬۰۰۰ تومان باشد.', 'Enter a conversion rate from 1 to 1,000,000 toman.'));
  if (value < 10000n || value > 50000n) warn(t('نرخ تبدیل را دوباره بررسی کنید','Double-check the conversion rate'),
    t('برای هر یک میلیون تومان رهن، کمتر از ۱۰ هزار یا بیشتر از ۵۰ هزار تومان اجاره وارد کرده‌اید. این بازه فقط برای تشخیص خطای ورود عدد است.','You entered under 10,000 or over 50,000 toman of rent per million of deposit. This range is a data-entry check.'));
  return value;
}
function readPercent(name, raw, min, max) {
  if (blank(raw)) return null;
  const value = percentage(raw);
  if (value === null || value < min || value > max) return flag(name, t(`درصدی بین ${percent(min)} و ${percent(max)} با حداکثر چهار رقم اعشار وارد کنید.`, `Enter a percentage from ${percent(min)} to ${percent(max)} with up to four decimal places.`));
  return value;
}
function setInput(name, value) {
  const node = $('in-' + name);
  if (node && document.activeElement !== node) node.value = value === null ? '' : number(value);
}
function show(html, lines, primary = null) {
  report = { html, lines, primary };
}
const withLabel = (label, value) => `${label} · ${value}`;
const equivalentLabel = () => t('ارزش معادل رهن کامل','Full-deposit equivalent');
const rateLabel = () => t('اجاره ماهانه به‌ازای یک میلیون تومان رهن','Monthly rent per million of deposit');
function convert() {
  const s = state.convert;
  const rate = readRate(s.rate);
  const locked = !blank(s.full);
  const sharing = $('share');
  let full = locked ? readMoney('full', s.full) : null;
  let deposit = null;
  let rent = null;
  const requestedShare = Math.round(Math.min(100, Math.max(0, Number(s.share) || 0)));
  if (!locked) {
    deposit = readMoney('deposit', s.deposit, !blank(s.rent));
    rent = readMoney('rent', s.rent, !blank(s.deposit));
    if (deposit !== null && rent !== null && rate !== null) {
      full = equivalent(deposit, rent, rate);
      if (full > LIMIT) full = flag('rent', t('رهن کامل از بیشینهٔ مبلغ قابل ورود بیشتر است.','The full deposit exceeds the maximum supported amount.'));
    }
    setInput('full', full);
  } else {
    if (full !== null && rate !== null) {
      if (s.anchor === 'deposit') {
        deposit = readMoney('deposit', s.deposit);
        if (deposit !== null && deposit > full) deposit = flag('deposit', t('مبلغ رهن نمی‌تواند از رهن کامل بیشتر باشد.', 'Deposit cannot exceed the full-deposit value.'));
      } else if (s.anchor === 'rent') {
        rent = readMoney('rent', s.rent);
        const maximum = monthlyFromFull(full, rate);
        if (rent !== null && rent > maximum) rent = flag('rent', t(`اجارهٔ ماهانه نمی‌تواند از ${amount(maximum)} بیشتر باشد.`, `Monthly rent cannot exceed ${amount(maximum)}.`));
        if (rent !== null) {
          const assigned = fullFromMonthly(rent, rate);
          deposit = full > assigned ? full - assigned : 0n;
        }
      } else {
        deposit = divide(full * BigInt(requestedShare), 100n);
      }
      if (s.anchor !== 'rent' && deposit !== null) rent = monthlyFromFull(full - deposit, rate);
    }
    if (s.anchor !== 'deposit') setInput('deposit', deposit);
    if (s.anchor !== 'rent') setInput('rent', rent);
  }
  const valid = full !== null && rate !== null && deposit !== null && rent !== null;
  const enabled = valid && full > 0n;
  if (sharing.disabled === enabled) sharing.disabled = !enabled;
  const shareText = $('shareText');
  if (!valid) {
    shareText.textContent = '—';
    sharing.removeAttribute('aria-valuetext');
    return;
  }
  const share = !enabled ? '0' : String(locked && s.anchor === 'share' ? requestedShare : divide(deposit * 100n, full));
  if (sharing.value !== share) sharing.value = share;
  shareText.textContent = percent(BigInt(sharing.value) * 10_000n);
  sharing.setAttribute('aria-valuetext', shareText.textContent);
  const lead = [equivalentLabel(), full];
  const other = [[depositLabel(),deposit],[rentLabel(),rent]];
  const transfer = full > 0n ? btn('lease-fee',t('رفتن به کمیسیون اجاره','Go to rental commission'),'quiet','bill') : '';
  show(metric(...lead, true) + `<div class="figures">${other.map(entry => metric(...entry)).join('')}</div>` +
    row(rateLabel(), amount(rate)) + transfer,
    [lead,...other,[rateLabel(),rate]].map(([label,value])=>withLabel(label,amount(value))), { deposit, rent, full, rate });
}
function rememberConversion() {
  const values = report?.primary;
  state.fee.incoming = values?.full > 0n ? {
    deposit:String(values.deposit), rent:String(values.rent), rate:String(values.rate)
  } : null;
}
function changeFeeType(type) {
  const s = state.fee;
  if (s.type === type) return;
  s.tariffs[s.type] = {factor:s.factor, cap:s.cap};
  const previous = s.tariffs[type];
  Object.assign(s,{type,factor:previous?.factor ?? '',cap:previous?.cap ?? ''});
}
function useConversionInFee(explicit = false) {
  const s = state.fee;
  if (!s.incoming) return;
  const canPrefill = s.type === 'lease' && s.mode === 'simple' &&
    (s.imported || (blank(s.deposit) && blank(s.rent)));
  if (!explicit && !canPrefill) return;
  changeFeeType('lease');
  Object.assign(s, s.incoming, {incoming:null,imported:true});
}
function warnRenewal(high) {
  const date = tehranDay();
  const active = date >= renewalReference.start && date <= renewalReference.end;
  warn(t('افزایش بیشتر از ۲۵٪','Increase above 25%'), high.join(' · ') + '. ' + (active ?
    t('مصوبهٔ ۱۴۰۵ برای تمدید مشمولِ اجارهٔ مسکونی، با درخواست مستأجر، سقف ۲۵٪ برای اجاره و پول پیش دارد. شرایط و استثناها را ببینید.', 'The 1405 rule caps increases in rent and deposit at 25% for qualifying residential renewals requested by the tenant. Check conditions and exceptions.') :
    t('۲۵٪ در اینجا فقط معیار مقایسه با مصوبهٔ ۱۴۰۵ است. مقررات تاریخ قرارداد را جداگانه بررسی کنید.', '25% is a reference to the 1405 rule. Check the rules for your contract dates.')),destination('renewal'));
}
function renewal() {
  const s = state.renewal;
  const rate = readRate(s.rate);
  const deposit = readMoney('deposit', s.deposit, !blank(s.rent));
  const rent = readMoney('rent', s.rent, !blank(s.deposit));
  let revised;
  if (s.mode === 'target') {
    const increase = readPercent('increase', s.increase, -PERCENT, 10n * PERCENT);
    if (increase !== null && increase > renewalReference.threshold)
      warnRenewal([withLabel(t('درصد واردشده','Entered increase'),percent(increase))]);
    if (rate === null || deposit === null || rent === null || increase === null) return;
    if (deposit === 0n && rent === 0n) {
      issue = t('برای محاسبهٔ درصد تغییر، ارزش قرارداد فعلی باید بیشتر از صفر باشد.', 'The current contract must have a positive value to calculate a percentage change.');
      return;
    }
    revised = renew(deposit, rent, rate, increase, s.apply);
    if (revised.impossible) {
      flag('increase', t('با ثابت ماندن مبلغ دیگر، این درصد مبلغی منفی می‌سازد. روش اعمال یا درصد را تغییر دهید.', 'This percentage would make one amount negative while the other is fixed. Change the percentage or how it is applied.'));
      return;
    }
  } else {
    revised = { deposit: readMoney('newDeposit', s.newDeposit, !blank(s.newRent)), rent: readMoney('newRent', s.newRent, !blank(s.newDeposit)) };
    if (rate === null || deposit === null || rent === null || revised.deposit === null || revised.rent === null) return;
  }
  const before = deposit * rate + rent * MILLION;
  const after = revised.deposit * rate + revised.rent * MILLION;
  const change = growthPercent(after - before, before);
  const labels = [t('پول پیش','Deposit'),t('اجارهٔ ماهانه','Monthly rent'),t('ارزش معادل کل','Overall equivalent value')];
  const changes = renewalChanges(deposit,rent,revised.deposit,revised.rent,before,after);
  const high = changes.flatMap(([over,value],i)=>over ? [withLabel(labels[i],percent(value))] : []);
  if (high.length) warnRenewal(high);
  const oldValue = equivalent(deposit, rent, rate);
  const newValue = equivalent(revised.deposit, revised.rent, rate);
  const label = t('ارزش معادل قرارداد جدید','New full-deposit equivalent');
  const newDepositLabel = t('پول پیش جدید','New deposit');
  const newRentLabel = t('اجارهٔ جدید در ماه','New monthly rent');
  const changeLabel = t('تغییر هزینهٔ کل قرارداد','Change in total contract value');
  const changeText = change === null ? t('قرارداد فعلی صفر است','Current contract is zero') : percent(change);
  const lead = s.mode === 'actual'
    ? `<div class="resultMain"><span>${changeLabel}</span><strong dir="auto">${changeText}</strong></div>`
    : metric(newRentLabel,revised.rent,true);
  const rows = [
    [t('ارزش معادل قرارداد فعلی','Current full-deposit equivalent'),amount(oldValue)],
    [s.mode === 'actual' ? label : changeLabel,s.mode === 'actual' ? amount(newValue) : changeText],
    [t('تفاوت مبلغ رهن','Deposit difference'),signed(revised.deposit - deposit)],
    [t('تفاوت اجارهٔ ماهانه','Monthly rent difference'),signed(revised.rent - rent)],
    [rateLabel(),amount(rate)]
  ];
  show(lead + `<div class="figures">${metric(newDepositLabel,revised.deposit)}${s.mode === 'actual' ? metric(newRentLabel,revised.rent) : metric(label,newValue)}</div>` + rows.map(entry=>row(...entry)).join(''),
    [[newDepositLabel,amount(revised.deposit)],[newRentLabel,amount(revised.rent)],s.mode === 'actual' ? [changeLabel,changeText] : [label,amount(newValue)],...rows].map(entry=>withLabel(...entry)));
}
function feeQuoteLabel(scopeTotal) {
  return scopeTotal ? t('پیشنهاد بنگاه برای دو طرف، پیش از مالیات','Agent quote for both parties before tax') :
    t('پیشنهاد بنگاه برای سهم شما، پیش از مالیات','Agent quote for your share before tax');
}
const enteredFeeLabel = () => t('مبلغ تعرفهٔ رسمی که وارد کردید','Official fee amount you entered');
function feeComparison(quoted, verified, reference = null) {
  const official = verified !== null;
  const baseline = verified ?? reference;
  if (quoted === null || baseline === null) return {html:'', line:''};
  const difference = quoted - baseline;
  const relation = difference > 0n ? 'above' : difference < 0n ? 'below' : 'equal';
  const titles = official ? {
    above:t('بالاتر از تعرفهٔ واردشده','Above the entered official fee'),
    below:t('پایین‌تر از تعرفهٔ واردشده','Below the entered official fee'),
    equal:t('برابر با تعرفهٔ واردشده','Equal to the entered official fee')
  } : {
    above:t('بالاتر از نمونهٔ تهران ۱۳۹۹','Above the historical Tehran benchmark'),
    below:t('پایین‌تر از نمونهٔ تهران ۱۳۹۹','Below the historical Tehran benchmark'),
    equal:t('برابر با نمونهٔ تهران ۱۳۹۹','Equal to the historical Tehran benchmark')
  };
  const symbol = relation === 'above' ? 'warning' : relation === 'below' ? 'down' : 'equal';
  const title = titles[relation];
  if (!official && difference !== 0n) {
    const relative = difference > 0n ? t('بیشتر','more') : t('کمتر','less');
    const delta = amount(difference > 0n ? difference : -difference);
    return {
      html:`<div class="feeStatus" data-benchmark="${relation}">
        <span class="feeStatusIcon">${icon(symbol)}</span>
        <strong>${title}</strong>
        <p class="feeStatusDifference"><b dir="auto">${delta}</b> <span>${relative}</span></p>
      </div>`,
      line:withLabel(title,`${relative} · ${delta}`)
    };
  }
  const detail = difference === 0n ? t('اختلافی در مبلغ نیست.','The amounts match.') :
    (difference > 0n ? t('بیشتر', 'more') : t('کمتر', 'less')) + ' · ' + amount(difference < 0n ? -difference : difference);
  return {
    html:`<div class="feeStatus feeStatus--${relation}">${icon(symbol)}<div><strong>${title}</strong><p>${detail}</p></div></div>`,
    line:withLabel(title,detail)
  };
}
function showEnteredFee(value, scopeTotal) {
  const label = enteredFeeLabel();
  const perPerson = t('سهم هر نفر با تقسیم برابر','Per person with an equal split');
  show(metric(label,value,true) + (scopeTotal ? row(perPerson,amount(divide(value,2n))) : ''),
    [withLabel(label,amount(value)), ...(scopeTotal ? [withLabel(perPerson,amount(divide(value,2n)))] : [])]);
}
function calculateSimpleSaleFee(s) {
  const q = s.saleQuote;
  const scopeTotal = q.quoteScope === 'total';
  const verified = blank(q.verifiedFee) ? null : readMoney('sale-verifiedFee',q.verifiedFee);
  if (q.quoteKind === 'reference') {
    if (issue) return;
    if (verified !== null) return showEnteredFee(verified,scopeTotal);
    const price = readMoney('tehran-value',s.tehran.value);
    if (price === null || price === 0n) return;
    const example = tehranFee('sale',{price},{sale:percentage(tehranReference.sale)},0n,null);
    const label = t('برآورد خرید و فروش بر اساس نمونهٔ تهران ۱۳۹۹، پیش از مالیات','Historical Tehran sale estimate (1399), before tax');
    const basis = t('ارزش معاملاتی ملک','Property transactional value');
    const value = scopeTotal ? example.subtotal : example.first;
    show(metric(label,value,true) + row(basis,amount(price)) + row(t('درصد نمونه برای هر طرف','Sample rate per party'),percent(percentage(tehranReference.sale))),
      [withLabel(label,amount(value)),withLabel(basis,amount(price)),destination('tehran')]);
    return;
  }
  const price = readMoney('price',s.price);
  if (price === null || price === 0n) return;
  const pct = q.quoteKind === 'percent' ? readPercent('sale-quotePercent',q.quotePercent,0n,PERCENT) : null;
  const quoted = q.quoteKind === 'amount' ? readMoney('sale-quoteAmount',q.quoteAmount) :
    pct === null ? null : divide(price * pct,PERCENT);
  if (issue || (quoted === null && verified === null)) return;
  const value = quoted ?? verified;
  const label = quoted === null ? enteredFeeLabel() : feeQuoteLabel(scopeTotal);
  const rows = [[t('قیمت معامله','Sale price'),amount(price)]];
  if (quoted !== null) {
    rows.push([t('پیشنهاد به درصدِ قیمت معامله','Quote as a percentage of the sale price'),percent(divide(quoted * PERCENT,price))]);
    if (verified !== null) rows.push([enteredFeeLabel(),amount(verified)]);
  }
  if (scopeTotal) rows.push([t('سهم هر نفر با تقسیم برابر','Per person with an equal split'),amount(divide(value,2n))]);
  const status = feeComparison(quoted,verified);
  const note = verified === null ? t('برای مقایسه با تعرفهٔ رسمی، مبلغ ثبت‌شدهٔ همین معامله را از بنگاه یا اتحادیه بگیرید و وارد کنید.','To compare against the official fee, enter the registered fee for this sale from the agent or local union.') : '';
  show(metric(label,value,true) + status.html + rows.map(entry=>row(...entry)).join('') +
    (note ? `<p class="note">${note}</p>` : ''),
    [withLabel(label,amount(value)),status.line,...rows.map(entry=>withLabel(...entry)),note].filter(Boolean));
}
function calculateSimpleFee(s) {
  const quoteActive = s.quoteKind !== 'reference';
  const scopeTotal = s.quoteScope === 'total';
  const verified = blank(s.verifiedFee) ? null : readMoney('verifiedFee',s.verifiedFee);
  if (issue) return;
  if (!quoteActive && verified !== null) return showEnteredFee(verified,scopeTotal);
  const {deposit, rent} = feeLeaseAmounts(s);
  if (deposit === null || rent === null || (deposit === 0n && rent === 0n)) return;
  const rate = deposit === 0n ? 0n : readRate(s.rate);
  if (rate === null) return;

  const equivalentRent = deposit * rate + rent * MILLION;
  const reference = tehranFee('lease', {deposit, rent}, {
    deposit:percentage(tehranReference.deposit), rent:percentage(tehranReference.rent)
  }, 0n, null);
  const referenceFee = scopeTotal ? reference.subtotal : reference.first;
  const referenceLabel = t('نمونهٔ تعرفهٔ تهران ۱۳۹۹، پیش از مالیات','Historical Tehran benchmark (1399), before tax');
  const equivalentLabel = t('اجارهٔ ماهانه با تبدیل پول پیش','Equivalent monthly rent including deposit');
  const referenceNote = t('نمونهٔ تهران ۱۳۹۹ با نیم درصد پول پیش و یک‌چهارم اجارهٔ یک ماه برای هر طرف محاسبه شده است. برای مبلغ قانونی امروز، تعرفهٔ همین قرارداد را استعلام کنید.','The 1399 Tehran example adds 0.5% of the deposit and one quarter of one month’s rent per party. Confirm the current official fee for this contract separately.');
  const source = destination('tehran');
  const referenceRows = [[equivalentLabel,amount(divide(equivalentRent,MILLION))]];

  let quoted = null;
  if (s.quoteKind === 'amount') {
    quoted = readMoney('quoteAmount',s.quoteAmount);
  } else if (quoteActive) {
    const base = s.quoteBasis === 'equivalent' || rent === 0n ? equivalentRent : rent * MILLION;
    const fraction = s.quoteKind === 'third' ? 3n : s.quoteKind === 'half' ? 2n : null;
    const pct = fraction === null ? readPercent('quotePercent',s.quotePercent,0n,10n * PERCENT) : null;
    if (fraction !== null) quoted = divide(base,MILLION * fraction);
    else if (pct !== null) quoted = divide(base * pct,MILLION * PERCENT);
  }
  if (issue) return;

  const label = quoted !== null ? feeQuoteLabel(scopeTotal) : scopeTotal ? referenceLabel :
    t('سهم هر نفر در نمونهٔ تهران ۱۳۹۹، پیش از مالیات','Per-person benchmark, Tehran 1399, before tax');
  const rows = [...referenceRows];
  if (quoted === null && !scopeTotal) {
    rows.unshift([t('مجموع نمونه برای دو طرف','Benchmark total for both parties'),amount(reference.subtotal)]);
  } else if (quoted !== null) {
    if (scopeTotal) rows.push([t('سهم هر نفر با تقسیم برابر','Per person with an equal split'),amount(divide(quoted,2n))]);
    if (rent > 0n) rows.push([t('پیشنهاد به درصدِ اجارهٔ یک ماه','Quote as a percentage of one month’s rent'),percent(divide(quoted * PERCENT,rent))]);
    if (deposit > 0n) rows.push([t('پیشنهاد به درصدِ اجارهٔ معادل','Quote as a percentage of equivalent rent'),percent(divide(quoted * PERCENT * MILLION,equivalentRent))]);
    rows.push([referenceLabel,amount(referenceFee)]);
    if (verified !== null) rows.push([enteredFeeLabel(),amount(verified)]);
  }
  const value = quoted ?? referenceFee;
  const sourceLabel = t('دیدن منبع نمونهٔ تهران ۱۳۹۹','See the historical Tehran schedule');
  const status = feeComparison(quoted,verified,referenceFee);
  show(metric(label,value,true) + status.html + rows.map(entry=>row(...entry)).join('') +
    `<p class="note">${referenceNote} <a href="${escape(source)}" target="_blank" rel="noopener noreferrer">${sourceLabel} ↗</a></p>`,
    [withLabel(label,amount(value)),status.line,...rows.map(entry=>withLabel(...entry)),referenceNote,source].filter(Boolean));
}
function fee() {
  const s = state.fee;
  if (s.mode === 'simple') return s.type === 'sale' ? calculateSimpleSaleFee(s) : calculateSimpleFee(s);
  if (s.mode === 'tehran') return calculateTehranFee(s);
  const official = s.mode === 'official';
  const vat = readPercent('vat', s.vat, 0n, PERCENT);
  const factor = readPercent(official ? 'factor' : 'custom', official ? s.factor : s.custom, 0n, PERCENT);
  let numerator, denominator = 1n, cap = null;
  let basis = '';
  if (official) {
    numerator = readMoney('value', s.value);
    if (!blank(s.cap)) cap = readMoney('cap', s.cap);
    basis = t('ارزش معاملاتی مادهٔ ۶۴','Article 64 transactional value');
  } else if (s.type === 'sale') {
    numerator = readMoney('price', s.price);
    basis = t('قیمت معامله','Sale price');
  } else {
    const rate = readRate(s.rate);
    const {deposit, rent} = feeLeaseAmounts(s);
    if (rate !== null && deposit !== null && rent !== null) numerator = deposit * rate + rent * MILLION;
    denominator = MILLION;
    basis = t('اجارهٔ ماهانهٔ معادل', 'Equivalent monthly rent');
  }
  if (issue || numerator == null || factor === null || vat === null) return;
  const values = commission(numerator, denominator, factor, vat, !official && s.quote === 'side', cap);
  const label = t('پرداختی کل دو طرف','Total payable by both parties');
  const first = s.type === 'sale' ? t('سهم خریدار','Buyer’s share') : t('سهم مستأجر','Tenant’s share');
  const second = s.type === 'sale' ? t('سهم فروشنده','Seller’s share') : t('سهم موجر','Landlord’s share');
  const rows = [
    [basis, amount(divide(numerator,denominator))],
    [!official && s.quote === 'side' ? t('درصد برآورد برای هر طرف','Estimate percentage per party') : t('ضریب واردشده برای دو طرف','Entered coefficient for both parties'),percent(factor)],
    ...(cap !== null ? [[t('سقف تعرفهٔ کل','Total fee cap'),amount(cap)]] : []),
    [t('حق‌الزحمهٔ پایهٔ کل','Total base fee'),amount(values.subtotal)],
    [t('مالیات بر ارزش افزوده','VAT') + ` (${percent(vat)})`, amount(values.tax)]
  ];
  const note = official ? t('محاسبه با فرض تقسیم برابر بین دو طرف. اعتبار اعداد ورودی را با منبع تعرفه بررسی کنید.', 'The fee is split equally. Check your figures against the tariff source.') : t('برآورد دستی با فرض تقسیم برابر بین طرفین.', 'Manual estimate assuming an equal split.');
  show(metric(label,values.total,true) + `<div class="figures">${metric(first,values.first)}${metric(second,values.second)}</div>` +
    rows.map(entry=>row(...entry)).join('') + `<p class="note">${note}</p>`,
    [[label,amount(values.total)],[first,amount(values.first)],[second,amount(values.second)],...rows].map(entry=>withLabel(...entry)).concat(official ? [destination('regulation'),note] : [note]));
}
function calculateTehranFee(s) {
  const amounts = s.type === 'sale' ? {price:readMoney('tehran-value',s.tehran.value)} : feeLeaseAmounts(s);
  const names = s.type === 'sale' ? ['sale'] : amounts.rent === 0n ? ['deposit'] : ['deposit','rent'];
  const rates = Object.fromEntries([...names,'vat'].map(name=>[name,readPercent('tehran-'+name,s.tehran[name] ?? tehranReference[name],0n,PERCENT)]));
  const cap = blank(s.tehran.cap) ? null : readMoney('tehran-cap',s.tehran.cap);
  const edited = [...names,'vat'].some(name=>rates[name] !== percentage(tehranReference[name])) || !blank(s.tehran.cap);
  if (edited) warn(t('مبنای محاسبه را تغییر دادید','You changed the calculation basis'),
    t('این نتیجه با درصد، سقف یا مالیات دلخواه شما حساب می‌شود. برای برگشت، «برگرداندن نرخ‌های پیش‌فرض» را بزنید.','The result uses your override. Choose Restore default rates to undo the override.'),destination('tehran'));
  if (issue || Object.values(amounts).some(value=>value === null) || Object.values(rates).some(value=>value === null)) return;
  const values = tehranFee(s.type,amounts,{rent:0n,...rates},rates.vat,cap);
  const resultLabel = t('مجموع پرداخت دو طرف','Total paid by both parties');
  const first = s.type === 'sale' ? t('سهم خریدار','Buyer’s share') : t('سهم مستأجر','Tenant’s share');
  const second = s.type === 'sale' ? t('سهم فروشنده','Seller’s share') : t('سهم موجر','Landlord’s share');
  const rows = [
    [t('کمیسیون دو طرف قبل از مالیات','Fee before VAT'),amount(values.subtotal)],
    [t('مالیات','VAT') + ` (${percent(rates.vat)})`,amount(values.tax)],
    [t('سقف ثابت کمیسیون','Fixed fee cap'),cap === null ? t('تأیید نشده و اعمال نشده','Unverified and not applied') : amount(cap)]
  ];
  show(metric(resultLabel,values.total,true) + `<div class="figures">${metric(first,values.first)}${metric(second,values.second)}</div>` + rows.map(entry=>row(...entry)).join(''),
    [[resultLabel,amount(values.total)],[first,amount(values.first)],[second,amount(values.second)],...rows].map(entry=>withLabel(...entry)).concat(destination('tehran')));
}
function compare() {
  const s = state.compare;
  const rate = readRate(s.rate);
  const months = money(s.months);
  if (months === null || months < 1n || months > 120n) flag('months',t('مدت قرارداد باید بین ۱ و ۱۲۰ ماه باشد.','Enter a term from 1 to 120 months.'));
  const offers = s.offers.map((offer,i) => {
    if (blank(offer.deposit) && blank(offer.rent) && blank(offer.fee)) return null;
    const deposit = readMoney(`offer-${i}-deposit`,offer.deposit,true);
    const rent = readMoney(`offer-${i}-rent`,offer.rent,true);
    const fee = readMoney(`offer-${i}-fee`,offer.fee,true);
    if (issue || deposit === null || rent === null || fee === null) return null;
    return { i, deposit, rent, fee, amenities:amenityRows(offer), ...scenario(deposit,rent,fee,months,rate) };
  }).filter(Boolean);
  if (issue || offers.length < 2) return;
  const sorted = [...offers].sort((a,b)=>a.comparable === b.comparable ? 0 : a.comparable < b.comparable ? -1 : 1);
  const cheapest = sorted[0].comparable;
  if (cheapest > 0n && sorted.at(-1).comparable >= cheapest * 2n) warn(t('اختلاف پیشنهادها زیاد است','The offers differ substantially'),
    t('هزینهٔ گران‌ترین پیشنهاد دست‌کم دو برابر ارزان‌ترین است. واحد تومان و تعداد صفرها را دوباره چک کنید.','The most expensive offer is at least twice the cheapest. Double-check the currency unit and number of digits.'));
  const offerName = i => `${t('پیشنهاد','Offer')} ${number(i+1)}`;
  const winner = sorted.filter(offer=>offer.comparable===cheapest).map(offer=>offerName(offer.i)).join(t(' و ',' and '));
  const totalLabel = t('هزینهٔ مقایسه‌ای','Comparable cost');
  const cashLabel = t('هزینهٔ نقدی دوره','Cash cost over term');
  const note = t('هزینهٔ نقدی شامل اجارهٔ دوره و هزینهٔ یک‌باره است. هزینهٔ مقایسه‌ای، معادل اجارهٔ مبلغ رهن را هم لحاظ می‌کند. اصل رهن جداگانه نمایش داده شده است.', 'Cash cost includes rent over the term and one-time fees. Comparable cost also includes the rental equivalent of the deposit. Deposit principal is shown separately.');
  show(`<div class="resultMain compareSummary"><div><span>${t('کمترین هزینهٔ مقایسه‌ای','Lowest comparable cost')}</span><strong>${winner}</strong></div><b dir="auto">${amount(cheapest)}</b></div>
    ${row(t('مدت قرارداد','Contract term'), `${number(months)} ${t('ماه','months')}`)}${row(rateLabel(), amount(rate))}
    <div class="scenarios">${offers.map(offer=>`<article class="scenario ${offer.comparable === cheapest ? 'bestOffer' : ''}"><h3>${offerName(offer.i)}</h3>${row(totalLabel,amount(offer.comparable))}${row(cashLabel,amount(offer.cash))}${row(depositLabel(),amount(offer.deposit))}${row(t('اختلاف با کمترین هزینه','Above lowest cost'),amount(offer.comparable-cheapest))}
      ${offer.amenities.length ? `<section class="amenityResult"><h4>${t('مشخصات ملک','Property details')}</h4>
        ${offer.amenities.map(([label,value,plain])=>row(label,plain ? escape(value) : value)).join('')}
      </section>` : ''}</article>`).join('')}</div><p class="note">${note}</p>`,
    [withLabel(t('کمترین هزینهٔ مقایسه‌ای','Lowest comparable cost'),winner),withLabel(t('مدت','Term'),`${number(months)} ${t('ماه','months')}`),withLabel(rateLabel(),amount(rate)),...offers.map(offer=>`${offerName(offer.i)} · ${withLabel(totalLabel,amount(offer.comparable))} · ${withLabel(cashLabel,amount(offer.cash))} · ${withLabel(depositLabel(),amount(offer.deposit))}${
      offer.amenities.length ? '\n' + offer.amenities.map(([label,value])=>withLabel(label,value)).join('\n') : ''
    }`),note]);
}
function valuation() {
  const s = state.valuation;
  const rate = readRate(s.rate);
  let value = null;
  if (s.priceMode === 'total') {
    value = readMoney('marketValue', s.marketValue);
  } else {
    const area = readPercent('area', s.area, 1n, 1_000_000_000n);
    const meterPrice = readMoney('meterPrice', s.meterPrice);
    if (area !== null && meterPrice !== null) value = divide(area * meterPrice, 10_000n);
  }
  if (value === null || rate === null) return;
  if (value <= 0n || value > LIMIT) {
    flag(s.priceMode === 'total' ? 'marketValue' : 'meterPrice',
      t('ارزش ملک باید مثبت و حداکثر ۱۵ رقم باشد.','Property value must be positive and at most 15 digits.'));
    return;
  }
  const values = [];
  const evidence = [];
  if (s.evidence === 'yield') {
    const annualYield = readPercent('yield', s.yield, 1n, PERCENT);
    if (annualYield === null) return;
    values.push(depositFromYield(value, annualYield, rate));
    evidence.push([t('بازدهی ناخالص سالانهٔ واردشده','Entered gross annual yield'),percent(annualYield)]);
  } else {
    s.offers.forEach((offer,i) => {
      if (['price','deposit','rent','adjustment'].every(key => blank(offer[key]))) return;
      const prefix = `offer-${i}-`;
      const price = readMoney(prefix+'price', offer.price);
      const deposit = readMoney(prefix+'deposit', offer.deposit, !blank(offer.rent));
      const rent = readMoney(prefix+'rent', offer.rent, !blank(offer.deposit));
      const adjustment = blank(offer.adjustment) ? 0n : readPercent(prefix+'adjustment',offer.adjustment,-500000n,500000n);
      if (price === null || price <= 0n) flag(prefix+'price',t('برای هر نمونه، ارزش روزِ مثبت وارد کنید.','Enter a positive market value for each comparable.'));
      if (deposit === null && rent === null) flag(prefix+'deposit',t('پول پیش یا اجارهٔ این نمونه را وارد کنید.','Enter this comparable’s deposit or rent.'));
      if (!price || deposit === null || rent === null || adjustment === null) return;
      if (deposit === 0n && rent === 0n) {
        flag(prefix+'deposit',t('پول پیش و اجاره نمی‌توانند هر دو صفر باشند.','Deposit and rent cannot both be zero.'));
        return;
      }
      const estimate = depositFromComparable(value,price,deposit,rent,rate,adjustment);
      values.push(estimate);
      evidence.push([`${t('برآورد از ملک مشابه','Estimate from comparable')} ${number(i+1)}`,amount(estimate)]);
      evidence.push([`${t('ارزش روز نمونه','Comparable market value')} ${number(i+1)}`,amount(price)]);
      evidence.push([`${depositLabel()} · ${t('نمونه','Comparable')} ${number(i+1)}`,amount(deposit)]);
      evidence.push([`${rentLabel()} · ${t('نمونه','Comparable')} ${number(i+1)}`,amount(rent)]);
      if (adjustment) evidence.push([`${t('تعدیل نمونه','Comparable adjustment')} ${number(i+1)}`,percent(adjustment)]);
    });
  }
  if (issue || !values.length) return;
  const { median, low, high } = marketRange(values);
  const title = t('برآورد رهن کامل','Estimated full deposit');
  const breakdown = [
    [t('ارزش روز ملک','Current market value'),amount(value)],
    [t('معادل اجارهٔ ماهانه','Equivalent monthly rent'),amount(monthlyFromFull(median,rate))],
    [rateLabel(),amount(rate)],
    ...(values.length > 1 ? [[t('بازهٔ نمونه‌های واردشده','Range from entered comparables'),`${amount(low)} – ${amount(high)}`]] : []),
    ...evidence
  ];
  const note = s.evidence === 'yield' ?
    t('این برآورد از ارزش ملک × بازدهی سالانه ÷ ۱۲ و سپس تبدیل اجاره به رهن به دست آمده است. برای قرارداد، ضوابط محل و تاریخ را جداگانه بررسی کنید.','This estimate multiplies value by annual yield, divides by 12, then converts rent to a deposit. Check local rules and dates for the contract.') :
    t('برای هر نمونه، نسبت اجارهٔ معادل به ارزش روز به ملک شما اعمال می‌شود. عدد اصلی میانهٔ نمونه‌هاست. این برآورد بازار است و اعتبارش به شباهت و تازگی نمونه‌ها بستگی دارد.','The equivalent rent-to-value ratio of each comparable is applied to your property. The headline number is the median. Its reliability depends on similarity and recency.');
  const transfer = median > 0n && median <= LIMIT ? btn('use-valuation',t('انتقال به تبدیل رهن و اجاره','Use in the rent converter'),'quiet','arrows') : '';
  show(metric(title,median,true) + breakdown.map(entry=>row(...entry)).join('') + `<p class="note">${note}</p>${transfer}`,
    [withLabel(title,amount(median)), ...breakdown.map(entry=>withLabel(...entry)), note], { full:median, rate });
}

const calculators = {valuation,convert,renewal,fee,compare};
let exporting = false;
async function exportResult(format) {
  if (exporting || !report) return;
  exporting = true;
  const card = document.querySelector('.resultStage');
  const snapshot = card.cloneNode(true);
  snapshot.dir = document.documentElement.dir;
  snapshot.lang = document.documentElement.lang;
  snapshot.querySelectorAll('.stageBar,.resultActions,[data-action=use-valuation],[data-action=lease-fee]').forEach(node => node.remove());
  const [sectionTitle, sectionIcon] = tabs()[state.tab];
  snapshot.querySelector('.resultTitle')?.insertAdjacentHTML('afterbegin',
    `<div class="exportIdentity"><b>${icon('house')}${t('ملک‌سنج', 'Melksanj')}</b><span>${icon(sectionIcon)}${sectionTitle}</span></div>`);
  const brand = document.createElement('footer');
  brand.className = 'exportBrand';
  const credit = document.createElement('strong');
  credit.textContent = raw('© ملک‌سنج · همهٔ حقوق محفوظ است.', '© Melksanj · All rights reserved.');
  const origin = document.createElement('span');
  origin.dir = 'ltr';
  origin.textContent = location.hostname;
  brand.append(credit, origin);
  snapshot.append(brand);
  const sources = [...new Set([
    ...[...warnings.values()].map(({source}) => source),
    ...(state.tab === 'fee' && state.fee.mode === 'official' ? [destination('regulation')] : []),
    ...(state.tab === 'fee' && (state.fee.mode === 'tehran' || report.lines.includes(destination('tehran'))) ? [destination('tehran')] : []),
    ...(state.tab === 'valuation' ? [destination('marketMethod'),destination('rentLaw')] : [])
  ].filter(Boolean))];
  if (sources.length) {
    const references = document.createElement('div');
    references.className = 'exportSources';
    const heading = document.createElement('h3');
    heading.textContent = raw('منابع', 'Sources');
    references.append(heading);
    snapshot.querySelectorAll('.note a,.warning a').forEach(link => {
      if (sources.includes(link.getAttribute('href'))) link.remove();
    });
    for (const url of sources) {
      const line = document.createElement('p');
      line.dir = 'ltr';
      line.textContent = url;
      references.append(line);
    }
    brand.before(references);
  }
  const refresh = () => $('workspace').querySelectorAll('[data-action^=export-]').forEach(button => button.disabled = exporting || !report);
  refresh();
  try {
    const { downloadResult } = await import('./result-export.mjs');
    await downloadResult(snapshot, { format });
  } catch (error) {
    console.error('Melksanj export failed', error);
    notify(t('خروجی ساخته نشد. دوباره تلاش کنید.', 'Could not create the export. Try again.'));
  } finally {
    exporting = false;
    refresh();
  }
}
function calculate() {
  issue = '';
  warnings.clear();
  report = null;
  $('workspace').querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
  $('workspace').querySelectorAll('[id^=hint-]').forEach(note => note.textContent = '');
  calculators[state.tab]();
  const rateSummary = $('rateSummary');
  if (rateSummary) {
    const rate = money(state[state.tab].rate);
    rateSummary.textContent = rate === null || rate === 0n || rate > MILLION ? t('تنظیم نرخ تبدیل','Adjust conversion rate') : t(`نرخ تبدیل ${amount(rate)} برای هر یک میلیون رهن`, `Conversion rate ${amount(rate)} per million of deposit`);
  }
  $('error').innerHTML = issue ? `${icon('warning')}<div><strong>${t('این عدد را بررسی کنید','Check this value')}</strong><p>${escape(issue)}</p></div>` : '';
  const notices = warningMarkup();
  if ($('warnings').innerHTML !== notices) $('warnings').innerHTML = notices;
  const empty = ({
    convert: t('رهن کامل یا مبلغ‌های پیشنهاد را وارد کنید تا نتیجه نمایش داده شود.','Enter the full deposit or the offered amounts to see the result.'),
    renewal: state.renewal.mode === 'target' ? t('پول پیش و اجارهٔ فعلی و درصد تغییر را وارد کنید.','Enter the current deposit, rent, and percentage change.') : t('پول پیش و اجارهٔ هر دو قرارداد را وارد کنید.','Enter the deposit and monthly rent for both contracts.'),
    valuation: t('ارزش ملک، نرخ تبدیل و دادهٔ بازار را وارد کنید تا برآورد رهن نمایش داده شود.','Enter the property value, conversion rate and market evidence to see the estimate.'),
    fee: state.fee.mode === 'simple' && state.fee.type === 'sale' ?
      (state.fee.saleQuote.quoteKind === 'reference' ?
        t('مبلغ ثبت‌شده یا ارزش معاملاتی ملک را وارد کنید.','Enter the registered fee or the property’s transactional value.') :
        t('قیمت ملک و درصد یا مبلغ پیشنهادی را وارد کنید.','Enter the sale price and the quoted percentage or amount.')) :
      state.fee.mode === 'simple' ? t('پول پیش یا اجارهٔ ماهانه را وارد کنید تا برآورد را ببینید.','Enter a deposit or monthly rent to see an estimate.') : state.fee.mode === 'tehran' ? t('مبلغ معامله را بنویسید. سهم هر نفر همین‌جا نمایش داده می‌شود.','Enter your transaction amount to see each person’s share.') : t('مبلغ و نرخ لازم را در فرم وارد کنید تا سهم هر نفر مشخص شود.','Enter the amount and applicable rate to see each party’s share.'),
  })[state.tab];
  const compareEmpty = t('حداقل دو پیشنهاد را وارد کنید تا قابل مقایسه باشند.', 'Enter at least two offers to compare them.');
  const corrected = t('پس از اصلاح ورودی، نتیجه دوباره محاسبه می‌شود.', 'The result will update when the input is corrected.');
  const html = report?.html ?? `<div class="empty">${issue ? corrected : state.tab === 'compare' ? compareEmpty : empty}</div>`;
  if (lastResultHtml !== html) {
    $('result').innerHTML = html;
    lastResultHtml = html;
  }
  $('workspace').querySelectorAll('[data-action=copy],[data-action=save],[data-action^=export-]').forEach(button =>
    button.disabled = !report || (exporting && button.dataset.action.startsWith('export-')));
}

function inputsChanged(input) {
  const fieldName = input.dataset.field;
  const working = state[state.tab];
  const raw = normalize(input.value);
  const offset = normalize(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
  const grouped = formatted(raw, input.dataset.kind);
  if (grouped !== input.value) {
    input.value = grouped;
    const caret = caretAt(grouped, offset);
    input.setSelectionRange(caret, caret);
  }
  if (fieldName.startsWith('sale-')) {
    working.saleQuote[fieldName.slice(5)] = raw;
  } else if (fieldName.startsWith('tehran-')) {
    working.tehran[fieldName.slice(7)] = raw;
  } else if (fieldName.startsWith('offer-')) {
    const [,index,part] = fieldName.split('-');
    working.offers[Number(index)][part] = raw;
  } else {
    working[fieldName] = raw;
    if (state.tab === 'convert' && fieldName === 'full') {
      working.anchor = 'share';
      if (blank(raw)) {
        Object.assign(working,{deposit:'',rent:''});
        setInput('deposit',null);
        setInput('rent',null);
      }
    } else if (state.tab === 'convert' && ['deposit','rent'].includes(fieldName)) {
      working.anchor = fieldName;
    }
    if (state.tab === 'fee' && ['deposit','rent'].includes(fieldName)) {
      working.imported = false;
      $('workspace').querySelector('.carryNote')?.remove();
    }
  }
  calculate();
  if (state.tab === 'convert') rememberConversion();
  persist();
}
function updateAmenity(input) {
  const { offer, amenity } = input.dataset;
  const record = state.compare.offers[Number(offer)];
  if (!record) return;
  const values = record.amenities ??= {};
  if (amenity === 'parking' || amenity === 'age') {
    input.value = normalize(input.value).replace(/[^0-9]/g,'').slice(0,input.maxLength);
  }
  if (input.value !== '') values[amenity] = input.value;
  else delete values[amenity];
  persist();
  calculate();
}
$('workspace').addEventListener('input', event => {
  const input = event.target;
  if (event.isComposing) return;
  if (input.matches('[data-amenity]')) { updateAmenity(input); return; }
  if (input.matches('[data-field]')) inputsChanged(input);
  if (input.id === 'share') {
    if (!report?.primary) return;
    Object.assign(state.convert,{full:String(report.primary.full),anchor:'share',share:Number(input.value)});
    calculate();
    rememberConversion();
  }
});
$('workspace').addEventListener('compositionend', event => {
  if (event.target.matches('[data-amenity]')) { updateAmenity(event.target); return; }
  if (event.target.matches('[data-field]')) inputsChanged(event.target);
});
$('workspace').addEventListener('beforeinput', event => {
  const input = event.target;
  if (!input.matches('[data-field]') || input.selectionStart !== input.selectionEnd || !event.cancelable) return;
  const caret = input.selectionStart;
  const backward = event.inputType === 'deleteContentBackward';
  const forward = event.inputType === 'deleteContentForward';
  const adjacent = input.value[backward ? caret - 1 : caret];
  if ((!backward && !forward) || !adjacent || !separator.test(adjacent)) return;
  const start = backward ? caret - 2 : caret;
  event.preventDefault();
  input.setRangeText('', start, start + 2, 'end');
  inputsChanged(input);
});
$('workspace').addEventListener('focusout', event => {
  const input = event.target;
  if (!input.matches('[data-field]')) return;
  input.value = formatted(input.value, input.dataset.kind);
});
$('workspace').addEventListener('change', event => {
  const input = event.target;
  if (input.id === 'share') { persist(); return; }
  if (!input.matches('[data-select]')) return;
  const name = input.dataset.select;
  const saleQuote = name.startsWith('sale-');
  const working = saleQuote ? state.fee.saleQuote : state[state.tab];
  const property = saleQuote ? name.slice(5) : name;
  if (state.tab === 'fee' && property === 'quoteScope') {
    working.verifiedByScope = {...working.verifiedByScope, [working.quoteScope]:working.verifiedFee};
    working.verifiedFee = working.verifiedByScope[input.value] ?? '';
  }
  working[property] = input.value;
  persist();
  if (state.tab === 'fee' && ['quoteKind','quoteScope'].includes(property)) updateView('#in-' + name);
  else calculate();
});

let toastTimer;
function notify(message) {
  $('toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').textContent = '', 2800);
}
function reportText() {
  return [t('ملک‌سنج','Melksanj'),tabs()[state.tab][0], ...report.lines,...[...warnings].map(([title,{message,source}])=>[title,message,source].filter(Boolean).join(' · '))].join('\n');
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify(t('نتیجه کپی شد.','Result copied.'));
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly','');
    box.style.cssText = 'position:fixed;inset-inline-start:-9999px';
    const active = document.activeElement;
    ($('history').open ? $('history') : document.body).append(box);
    box.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch {}
    box.remove();
    active?.focus();
    if (copied) notify(t('نتیجه کپی شد.','Result copied.'));
    else notify(t('مرورگر اجازهٔ کپی نداد. نتیجه را می‌توانید دستی انتخاب کنید.','The browser did not allow copying. You can select the result manually.'));
  }
}
function uuid() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
}
function history() {
  const dialog = $('history');
  dialog.setAttribute('aria-labelledby','history-title');
  dialog.innerHTML = `<div class="dialogHead"><h2 id="history-title">${t('سوابق محاسبه','Saved calculations')}</h2>
  <button class="quiet iconOnly" aria-label="${t('بستن','Close')}" data-action="close-history" autofocus>${icon('close')}</button></div>
  ${state.saved.length ? state.saved.map(item => `<article class="saved"><h3>${escape(tabs()[item.tab]?.[0] ?? '')}</h3>
  <small>${new Date(item.date).toLocaleString(locale())}</small><p>${escape(item.text)}</p><div class="presets">
  ${btn('copy-item:'+escape(item.id),t('کپی','Copy'))}${btn('remove-item:'+escape(item.id),t('حذف','Delete'))}</div></article>`).join('') :
  `<p class="empty">${t('با «ذخیره نتیجه» یک محاسبه را به سوابق اضافه کنید.','Use Save result to add a calculation to history.')}</p>`}`;
  if (!dialog.open) dialog.showModal();
}
$('workspace').addEventListener('toggle', event => {
  if (event.target !== $('feeAdvanced') || event.target.open || state.fee.mode === 'simple') return;
  state.fee.mode = 'simple';
  persist();
  updateView('#feeAdvanced > summary');
}, true);
function updateView(selector) {
  render(Boolean($('rateDetails')?.open));
  if (selector) $('workspace').querySelector(selector)?.focus({ preventScroll: true });
}
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-clear-browser')) {
    if (!window.confirm(raw('مبالغ، سناریوها و تنظیمات این مرورگر پاک شوند؟', 'Clear amounts, scenarios and preferences from this browser?'))) return;
    try {
      localStorage.removeItem(key);
      window.location.reload();
    } catch {
      $('toast').textContent = raw('حذف داده‌ها ممکن نشد. از تنظیمات مرورگر استفاده کنید.', 'Could not clear the data. Use your browser settings.');
    }
    return;
  }
  if (button.dataset.tab) {
    state.tab = button.dataset.tab;
    if (state.tab === 'fee') useConversionInFee();
    persist();
    render();
    if (sectionNav.classList.contains('isDocked')) $('workspace').scrollIntoView({ block:'start' });
    return;
  }
  if (button.dataset.set) {
    const { set, value } = button.dataset;
    const group = state[state.tab];
    if (state.tab === 'fee' && set === 'type') changeFeeType(value);
    else group[set] = value;
    persist();
    updateView(`[data-set="${set}"][data-value="${value}"]`);
    return;
  }
  const action = button.dataset.action;
  switch (action) {
    case 'language':
    case 'theme': {
      if (action === 'language') state.lang = state.lang === 'en' ? 'fa' : 'en';
      else state.theme = state.theme === 'dark' ? 'light' : 'dark';
      persist();
      const open = Boolean($('rateDetails')?.open);
      frame();
      render(open);
      $('top').querySelector(`[data-action="${action}"]`).focus({ preventScroll: true });
      break;
    }
    case 'reset': {
      const active = state.tab;
      const {type, mode} = state.fee;
      state[active] = structuredClone(initial[active]);
      if (active === 'convert') state.fee.incoming = null;
      if (active === 'fee') Object.assign(state.fee,{type,mode});
      persist();
      render();
      $('workspace').querySelector('[data-action=reset]').focus({ preventScroll:true });
      notify(t('فرم پاک شد. مبلغ‌های تازه را وارد کنید.','Form cleared. You can enter new amounts.'));
      break;
    }
    case 'use-valuation': {
      if (state.tab !== 'valuation' || !report?.primary || report.primary.full > LIMIT) break;
      const { full, rate } = report.primary;
      Object.assign(state.convert, { full:String(full), rate:String(rate), anchor:'share' });
      state.tab = 'convert';
      updateView('#in-full');
      rememberConversion();
      persist();
      $('workspace').scrollIntoView({ block:'start' });
      break;
    }
    case 'lease-fee': {
      if (state.tab !== 'convert' || !report?.primary) break;
      rememberConversion();
      useConversionInFee(true);
      state.fee.mode = 'simple';
      state.tab = 'fee';
      persist();
      updateView('#in-deposit');
      $('workspace').scrollIntoView({block:'start'});
      break;
    }
    case 'reset-tehran':
      const {value} = state.fee.tehran;
      state.fee.tehran = value === undefined ? {} : {value};
      persist();
      render();
      $('tehranDetails').open = true;
      $('workspace').querySelector('[data-action=reset-tehran]').focus({ preventScroll:true });
      break;
    case 'jump-result': {
      const heading = $('result-heading');
      heading.focus({ preventScroll:true });
      heading.scrollIntoView({ block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      break;
    }
    case 'sample':
      if (state.tab === 'renewal') Object.assign(state.renewal,{deposit:'500000000',rent:'15000000',newDeposit:'500000000',newRent:'21000000',increase:'20',rate:'30000'});
      if (state.tab === 'compare') Object.assign(state.compare,{months:'12',rate:'30000',offers:[{deposit:'500000000',rent:'15000000',fee:'5000000'},{deposit:'700000000',rent:'8000000',fee:'6000000'}]});
      persist();
      updateView('[data-action=sample]');
      break;
    case 'add-offer':
      if (state.compare.offers.length < 3) state.compare.offers.push({deposit:'',rent:'',fee:''});
      persist();
      updateView('#in-offer-2-deposit');
      break;
    case 'remove-offer':
      if (state.compare.offers.length > 2) state.compare.offers.pop();
      persist();
      updateView('[data-action=add-offer]');
      break;
    case 'save': {
      if (!report) break;
      const text = reportText();
      if (state.saved[0]?.text === text) { notify(t('این نتیجه قبلاً ذخیره شده است.','This result is already saved.')); break; }
      state.saved.unshift({id:uuid(),tab:state.tab,date:new Date().toISOString(),text});
      state.saved = state.saved.slice(0, 12);
      persist();
      notify(storageAvailable ? t('نتیجه در سوابق ذخیره شد.','Result saved to history.') : t('نتیجه تا زمان باز بودن این صفحه در سوابق می‌ماند.','Result is saved for this page session.'));
      break;
    }
    case 'export-png':
    case 'export-pdf':
      void exportResult(action.slice(7));
      break;
    case 'copy':
      if (report) void copy(reportText());
      break;
    case 'history':
      history();
      break;
    case 'close-history':
      $('history').close();
      break;
    default:
      if (action?.startsWith('copy-item:')) {
        const item = state.saved.find(entry => entry.id === action.slice(10));
        if (item) void copy(item.text);
      }
      if (action?.startsWith('remove-item:')) {
        state.saved = state.saved.filter(entry => entry.id !== action.slice(12));
        persist();
        history();
        $('history').querySelector('[data-action=close-history]').focus();
      }
  }
});

frame();
render();

const sectionNav = $('nav');
const navMarker = $('navMarker');
const backToTop = $('backToTop');
let navFrame = 0;
function updateDock() {
  const pastNav = navMarker.getBoundingClientRect().bottom <= 8;
  sectionNav.classList.toggle('isDocked', pastNav);
  backToTop.hidden = !pastNav;
}
addEventListener('scroll', () => {
  if (navFrame) return;
  navFrame = requestAnimationFrame(() => {
    navFrame = 0;
    updateDock();
  });
}, { passive:true });
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--nav-clearance', `${sectionNav.offsetHeight + 20}px`);
  updateDock();
}).observe(sectionNav);
updateDock();
backToTop.addEventListener('click', () => {
  $('top').querySelector('.brand').focus({ preventScroll:true });
  window.scrollTo({ top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
});

loadContent().then(settings => {
  if (!settings || Object.keys(content).length) return;
  content = settings;
  if (!Object.keys(settings.text ?? {}).length && !Object.keys(settings.links ?? {}).length) {
    applyTheme(settings);
    return;
  }
  frame();
  render(Boolean($('rateDetails')?.open));
});

if (previewMode) {
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'melksanj-preview') return;
    content = event.data.content ?? {};
    if (['fa', 'en'].includes(event.data.lang)) state.lang = event.data.lang;
    if (['light', 'dark'].includes(event.data.theme)) state.theme = event.data.theme;
    if (Object.hasOwn(views, event.data.tab)) state.tab = event.data.tab;
    frame();
    render(Boolean($('rateDetails')?.open));
  });
}
