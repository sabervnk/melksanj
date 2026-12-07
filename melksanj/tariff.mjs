export const regulationUrl = 'https://hoghogh.ai/circulars/c-5128c46d';

const tehranDate = new Intl.DateTimeFormat('en-CA', {
  timeZone:'Asia/Tehran', year:'numeric', month:'2-digit', day:'2-digit'
});

export function tehranDay() {
  const values = Object.fromEntries(tehranDate.formatToParts().map(part => [part.type, part.value]));
  return [values.year, values.month, values.day].join('-');
}
