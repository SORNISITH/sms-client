export interface ServiceInfo {
  code: string;
  name: string;
  basePrice: number;
  successRate: number;
  sender: string;
  smsTemplate: (code: string) => string;
}

export interface CountryInfo {
  code: string;
  apiCode: string;
  name: string;
  dial: string;
  areaCodes: string[];
  localDigits: number;
  priceMultiplier: number;
  stockBase: number;
}

export const SERVICES: ServiceInfo[] = [
  {
    code: 'tg',
    name: 'Telegram',
    basePrice: 0.45,
    successRate: 96.4,
    sender: 'Telegram',
    smsTemplate: (c) => `Telegram code: ${c}. You can also tap on this link to log in. Do not give this code to anyone.`,
  },
  {
    code: 'wa',
    name: 'WhatsApp',
    basePrice: 0.55,
    successRate: 93.8,
    sender: 'WhatsApp',
    smsTemplate: (c) => `<#> Your WhatsApp code: ${c.slice(0, 3)}-${c.slice(3)}. Do not share this code with others.`,
  },
  {
    code: 'ds',
    name: 'Discord',
    basePrice: 0.28,
    successRate: 98.1,
    sender: 'Discord',
    smsTemplate: (c) => `Your Discord verification code is: ${c}`,
  },
  {
    code: 'ig',
    name: 'Instagram',
    basePrice: 0.35,
    successRate: 94.5,
    sender: 'Instagram',
    smsTemplate: (c) => `${c} is your Instagram code. Don't share it.`,
  },
  {
    code: 'go',
    name: 'Google',
    basePrice: 0.6,
    successRate: 91.2,
    sender: 'Google',
    smsTemplate: (c) => `G-${c} is your Google verification code.`,
  },
  {
    code: 'tw',
    name: 'X (Twitter)',
    basePrice: 0.32,
    successRate: 95.0,
    sender: 'X',
    smsTemplate: (c) => `Your X confirmation code is ${c}.`,
  },
  {
    code: 'lf',
    name: 'TikTok',
    basePrice: 0.3,
    successRate: 94.1,
    sender: 'TikTok',
    smsTemplate: (c) => `[TikTok] ${c} is your verification code, valid for 5 minutes.`,
  },
  {
    code: 'fb',
    name: 'Facebook',
    basePrice: 0.38,
    successRate: 92.7,
    sender: 'Facebook',
    smsTemplate: (c) => `${c} is your Facebook confirmation code.`,
  },
  {
    code: 'bw',
    name: 'Signal',
    basePrice: 0.4,
    successRate: 96.9,
    sender: 'Signal',
    smsTemplate: (c) => `<#> Your Signal verification code: ${c.slice(0, 3)}-${c.slice(3)}`,
  },
  {
    code: 'fu',
    name: 'Snapchat',
    basePrice: 0.34,
    successRate: 93.4,
    sender: 'Snapchat',
    smsTemplate: (c) => `Snapchat Code: ${c}. Happy Snapping!`,
  },
];

export const COUNTRIES: CountryInfo[] = [
  { code: 'us', apiCode: '187', name: 'United States', dial: '+1', areaCodes: ['202', '312', '415', '646', '702'], localDigits: 7, priceMultiplier: 1.4, stockBase: 1420 },
  { code: 'gb', apiCode: '16', name: 'United Kingdom', dial: '+44', areaCodes: ['7400', '7700', '7911'], localDigits: 6, priceMultiplier: 1.25, stockBase: 880 },
  { code: 'de', apiCode: '43', name: 'Germany', dial: '+49', areaCodes: ['151', '157', '176'], localDigits: 7, priceMultiplier: 1.35, stockBase: 610 },
  { code: 'nl', apiCode: '48', name: 'Netherlands', dial: '+31', areaCodes: ['61', '62', '64'], localDigits: 7, priceMultiplier: 1.2, stockBase: 540 },
  { code: 'ca', apiCode: '36', name: 'Canada', dial: '+1', areaCodes: ['416', '514', '604', '647'], localDigits: 7, priceMultiplier: 1.3, stockBase: 730 },
  { code: 'id', apiCode: '6', name: 'Indonesia', dial: '+62', areaCodes: ['812', '813', '857'], localDigits: 8, priceMultiplier: 0.55, stockBase: 3250 },
  { code: 'ph', apiCode: '4', name: 'Philippines', dial: '+63', areaCodes: ['917', '918', '927'], localDigits: 7, priceMultiplier: 0.6, stockBase: 2140 },
  { code: 'br', apiCode: '73', name: 'Brazil', dial: '+55', areaCodes: ['119', '219', '319'], localDigits: 8, priceMultiplier: 0.75, stockBase: 1180 },
  { code: 'jp', apiCode: '182', name: 'Japan', dial: '+81', areaCodes: ['70', '80', '90'], localDigits: 8, priceMultiplier: 1.8, stockBase: 195 },
  { code: 'sg', apiCode: '196', name: 'Singapore', dial: '+65', areaCodes: ['81', '82', '91'], localDigits: 6, priceMultiplier: 1.5, stockBase: 320 },
];

export function calcPrice(service: ServiceInfo, country: CountryInfo): number {
  return Math.round(service.basePrice * country.priceMultiplier * 100) / 100;
}

export function calcStock(service: ServiceInfo, country: CountryInfo): number {
  // Deterministic mock stock per pair so numbers stay stable between ticks.
  const hash = (service.code.charCodeAt(0) * 31 + (service.code.charCodeAt(1) || 7) * 17 + country.code.charCodeAt(0) * 13) % 100;
  return Math.max(12, Math.round(country.stockBase * (0.35 + hash / 100)));
}
