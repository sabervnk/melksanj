export const adminValidation = {
  required: ['این فیلد را تکمیل کنید.', 'Complete this field.'],
  short: ['رمز جدید باید حداقل ۱۴ نویسه داشته باشد.', 'Use at least 14 characters for the new password.'],
  link: ['نشانی معتبری وارد کنید.', 'Enter a valid link.'],
  invalid: ['مقدار این فیلد را بررسی کنید.', 'Check the value in this field.'],
};
export const portfolioValidation = {
  required: ['این فیلد را تکمیل کنید.', 'Complete this field.'],
  email: ['یک نشانی ایمیل معتبر وارد کنید.', 'Enter a valid email address.'],
  long: ['متن را تا حد مجاز کوتاه کنید.', 'Shorten this entry to the allowed length.'],
  invalid: ['مقدار این فیلد را بررسی کنید.', 'Check the value in this field.'],
  verification: ['ابتدا بررسی امنیتی را تکمیل کنید.', 'Complete the security check first.'],
  failure: ['ارسال پیام انجام نشد. دوباره تلاش کنید.', 'Unable to send your message. Please try again.'],
};
export const validationRows = [
  ...Object.entries(adminValidation).map(([reason,[fa,en]])=>({key:'validation.admin.'+reason,section:'validation',fa,en})),
  ...Object.entries(portfolioValidation).map(([reason,[fa,en]])=>({key:'validation.portfolio.'+reason,section:'portfolioValidation',fa,en})),
];
