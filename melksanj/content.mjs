export const themeGroups = [
  {
    label: ['پس‌زمینه و شیشهٔ سایت', 'Page background and glass'],
    fields: [
      ['bg', 'رنگ پایهٔ پس‌زمینهٔ صفحه', 'Page background', '#f2f4f5', '#131d27'],
      ['ambientCool', 'هالهٔ رنگی اولِ پس‌زمینه', 'First background glow', '#b8ccdf', '#344d68'],
      ['ambientWarm', 'هالهٔ رنگی دومِ پس‌زمینه', 'Second background glow', '#edcec2', '#513b40'],
      ['paper', 'رنگ پایهٔ کارت‌های شیشه‌ای', 'Glass card color', '#ffffff', '#202e3b'],
      ['solid', 'رنگ پایهٔ سطوح داخلی', 'Inset surface color', '#f4f6f8', '#192531'],
      ['glassShine', 'بازتاب روشنِ شیشه', 'Glass reflection', '#ffffff', '#d7e6ff'],
      ['edge', 'خطوط جداکننده و لبهٔ کارت‌ها', 'Dividers and card edges', '#d9e0e6', '#404f60']
    ]
  }, {
    label: ['نوشته‌ها و لینک‌ها', 'Text and links'],
    fields: [
      ['ink', 'متن اصلی صفحه', 'Main text', '#172735', '#f3f5f9'],
      ['sub', 'توضیحات و متن فرعی', 'Secondary text', '#3c4b58', '#c3cdd8'],
      ['muted', 'متن کم‌رنگ و راهنمای فیلدها', 'Muted text and field hints', '#52616d', '#aebccc'],
      ['accent', 'لینک‌ها و رنگ تأکیدی عمومی', 'Links and global accent', '#9f361e', '#ffc2ac'],
      ['focus', 'خط دور گزینه هنگام پیمایش با صفحه‌کلید', 'Keyboard focus outline', '#a84028', '#ffab93']
    ]
  }, {
    label: ['سربرگ و بنر اصلی', 'Header and hero banner'],
    fields: [
      ['headerSurface', 'پس‌زمینهٔ نوار لوگو و ابزارها', 'Header bar background', '#eff3f7', '#223042'],
      ['headerText', 'نام و توضیح کنار لوگو', 'Brand name and subtitle', '#172735', '#f3f5f9'],
      ['hero', 'پس‌زمینهٔ بنر اصلی', 'Hero banner background', '#202e3e', '#202e3e'],
      ['heroShade', 'رنگ پوشش روی عکس بنر', 'Hero image overlay', '#233443', '#233443'],
      ['heroText', 'تیتر اصلی بنر', 'Hero headline', '#f5f8fb', '#f5f8fb'],
      ['heroAccent', 'بخش رنگی تیتر بنر', 'Hero headline accent', '#ff9e84', '#ff9e84'],
      ['heroDescription', 'توضیح زیر تیتر بنر', 'Hero description', '#dbe6f0', '#dbe6f0'],
      ['heroBadge', 'متن نشان بالای تیتر', 'Hero badge text', '#ffd2c6', '#ffd2c6']
    ]
  }, {
    label: ['منوی محاسبه‌گرها و مراحل', 'Calculator menu and steps'],
    fields: [
      ['navSurface', 'پس‌زمینهٔ نوار منو', 'Menu bar background', '#ffffff', '#202e3b'],
      ['navPinned', 'پس‌زمینهٔ منوی چسبان هنگام اسکرول', 'Sticky menu background', '#ffffff', '#202e3b'],
      ['navButton', 'سطح گزینهٔ عادی منو', 'Menu item background', '#f4f6f8', '#192531'],
      ['navText', 'متن و آیکون گزینهٔ عادی', 'Menu item text and icon', '#3c4b58', '#c3cdd8'],
      ['navHover', 'سطح گزینهٔ منو زیر نشانگر', 'Menu item hover background', '#ffffff', '#34475a'],
      ['navHoverText', 'متن گزینهٔ منو زیر نشانگر', 'Menu item hover text', '#3c4b58', '#c3cdd8'],
      ['navActive', 'سطح گزینهٔ انتخاب‌شدهٔ منو', 'Selected menu item background', '#e2b8ad', '#815c51'],
      ['navActiveText', 'متن گزینهٔ انتخاب‌شدهٔ منو', 'Selected menu item text', '#862e1b', '#ffd4c6'],
      ['stepSurface', 'پس‌زمینهٔ مراحل عادی', 'Step backgrounds', '#ffffff', '#202e3b'],
      ['stepActive', 'پس‌زمینهٔ مرحلهٔ فعلی', 'Current step background', '#e2b8ad', '#815c51'],
      ['stepActiveText', 'متن مرحلهٔ فعلی', 'Current step text', '#862e1b', '#ffd4c6']
    ]
  }, {
    label: ['دکمه‌ها و حالت‌های تعاملی', 'Buttons and interaction states'],
    fields: [
      ['buttonSurface', 'سطح دکمهٔ عادی', 'Default button background', '#ffffff', '#202e3b'],
      ['buttonText', 'متن و آیکون دکمهٔ عادی', 'Default button text and icon', '#9f361e', '#ffc2ac'],
      ['buttonHover', 'سطح دکمه زیر نشانگر', 'Button hover background', '#ffffff', '#34475a'],
      ['buttonHoverText', 'متن دکمه زیر نشانگر', 'Button hover text', '#9f361e', '#ffc2ac'],
      ['buttonSelected', 'سطح گزینهٔ انتخاب‌شده در فرم', 'Selected form control background', '#e2b8ad', '#815c51'],
      ['buttonSelectedText', 'متن گزینهٔ انتخاب‌شده در فرم', 'Selected form control text', '#862e1b', '#ffd4c6'],
      ['buttonPrimary', 'سطح دکمهٔ اصلی (مانند دانلود عکس)', 'Primary action background', '#e2b8ad', '#815c51'],
      ['buttonPrimaryText', 'متن دکمهٔ اصلی', 'Primary action text', '#862e1b', '#ffd4c6'],
      ['buttonTop', 'سطح دکمهٔ بازگشت به بالا', 'Back-to-top button background', '#ffffff', '#202e3b'],
      ['buttonTopText', 'آیکون دکمهٔ بازگشت به بالا', 'Back-to-top icon', '#862e1b', '#ffd4c6']
    ]
  }, {
    label: ['فرم‌ها، کارت‌ها و نتیجه', 'Forms, cards and results'],
    fields: [
      ['formSurface', 'سطح کارت فرم محاسبه', 'Calculator form card background', '#ffffff', '#202e3b'],
      ['formTitle', 'عنوان فرم محاسبه', 'Calculator form title', '#172735', '#f3f5f9'],
      ['fieldSurface', 'پس‌زمینهٔ فیلد ورودی', 'Input field background', '#f4f6f8', '#192531'],
      ['fieldEdge', 'لبهٔ فیلد ورودی', 'Input field edge', '#d9e0e6', '#404f60'],
      ['fieldLabel', 'برچسب بالای فیلد', 'Input label', '#172735', '#f3f5f9'],
      ['fieldText', 'مقدار داخل فیلد', 'Input value', '#172735', '#f3f5f9'],
      ['slider', 'رنگ نوار لغزنده', 'Range slider', '#b8452b', '#b8452b'],
      ['optionsSurface', 'پس‌زمینهٔ گروه گزینه‌های فرم', 'Form option group background', '#f4f6f8', '#192531'],
      ['compareSurface', 'پس‌زمینهٔ کارت پیشنهادها', 'Comparison offer cards', '#f4f6f8', '#192531'],
      ['mint', 'ته‌رنگ مشترک انتخاب و نتیجه', 'Shared selection and result tint', '#fceae4', '#50342e'],
      ['mintText', 'رنگ مشترک متن انتخاب و نتیجه', 'Shared selection and result text', '#862e1b', '#ffd4c6'],
      ['resultSurface', 'سطح کارت نتیجه', 'Result card background', '#fceae4', '#50342e'],
      ['resultMetric', 'سطح کادر مبلغ اصلی', 'Headline amount background', '#fceae4', '#50342e'],
      ['resultValue', 'رنگ مبلغ اصلی نتیجه', 'Headline result amount', '#862e1b', '#ffd4c6'],
      ['resultTitle', 'عنوان بخش نتیجه', 'Result section title', '#862e1b', '#ffd4c6']
    ]
  }, {
    label: ['راهنما، فوتر و پیام‌ها', 'Guide, footer and messages'],
    fields: [
      ['guideSurface', 'سطح کارت راهنما و منابع', 'Guide and sources background', '#ffffff', '#202e3b'],
      ['footerSurface', 'پس‌زمینهٔ فوتر', 'Footer background', '#ffffff', '#202e3b'],
      ['footerText', 'متن فوتر و حق نشر', 'Footer and copyright text', '#52616d', '#aebccc'],
      ['footerLink', 'متن لینک طراح در فوتر', 'Footer designer link', '#9f361e', '#ffc2ac'],
      ['dialogSurface', 'پس‌زمینهٔ پنجرهٔ سوابق', 'History dialog background', '#ffffff', '#202e3b'],
      ['toastSurface', 'پس‌زمینهٔ اعلان کوتاه', 'Toast notification background', '#263646', '#263646'],
      ['toastText', 'متن اعلان کوتاه', 'Toast notification text', '#f4f8ff', '#f4f8ff'],
      ['error', 'متن خطای ورودی', 'Input error text', '#972b20', '#ffb9ac'],
      ['danger', 'پس‌زمینهٔ پیام خطا', 'Error message background', '#fff0ec', '#472723'],
      ['warningBg', 'پس‌زمینهٔ هشدار', 'Warning background', '#fff4dd', '#44321d'],
      ['warningText', 'متن هشدار', 'Warning text', '#603704', '#ffe0a8'],
      ['warningEdge', 'لبهٔ کادر هشدار', 'Warning edge', '#efcf91', '#8e6c3a']
    ]
  }
];
export const themeFields = Object.fromEntries(
  themeGroups.flatMap(({ fields }) => fields.map(([key, ...details]) => [key, details]))
);
const inheritedThemeKeys = new Set([
  'bg','ink','sub','muted','paper','solid','edge','accent','mint','mintText',
  'focus','error','warningBg','warningText','warningEdge'
]);
export const fonts = {
  vazirmatn: 'YekanBakh, Vazirmatn, system-ui, sans-serif',
  yekanbakh: 'YekanBakh, Vazirmatn, system-ui, sans-serif',
  system: 'system-ui, sans-serif',
  serif: 'Georgia, serif',
  mono: 'ui-monospace, monospace'
};
export const textKey = (fa, en) => JSON.stringify([fa, en]);
export const localized = (content, lang, fa, en) => {
  const value = content?.text?.[textKey(fa, en)]?.[lang];
  return typeof value === 'string' && value !== '' ? value : (lang === 'en' ? en : fa);
};
export const isColor = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
export function applyTheme(content) {
  const root = document.documentElement;
  const theme = content.theme?.[root.dataset.theme] ?? {};
  for (const key of Object.keys(themeFields)) {
    const property = (inheritedThemeKeys.has(key) ? '--' : '--cms-') + key;
    if (isColor(theme[key])) root.style.setProperty(property, theme[key]);
    else root.style.removeProperty(property);
  }
  const { size, font, radius, width } = content.appearance ?? {};
  root.style.fontSize = Number.isInteger(size) && size >= 13 && size <= 24 ? size + 'px' : '';
  root.style.setProperty('--cms-font', Object.hasOwn(fonts, font) ? fonts[font] : '');
  root.style.setProperty('--cms-radius', Number.isInteger(radius) && radius >= 0 && radius <= 40 ? radius + 'px' : '');
  root.toggleAttribute('data-custom-radius', Number.isInteger(radius) && radius >= 0 && radius <= 40);
  root.toggleAttribute('data-custom-width', Number.isInteger(width) && width >= 860 && width <= 1600);
  root.style.setProperty('--cms-width', Number.isInteger(width) && width >= 860 && width <= 1600 ? width + 'px' : '');
}
export async function loadContent() {
  try {
    const response = await fetch('/api/site-content', { signal: AbortSignal.timeout(4000) });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}
