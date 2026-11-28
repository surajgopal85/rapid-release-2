export const BRAND = { appName: 'GLP-1 Tracker', primaryColor: '#176B55' };
export const PRICING = { entitlement: 'premium' };
// Only public, platform-specific RevenueCat SDK keys belong in Expo public env.
export const REVENUECAT_IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
export const SUPPORT_URL = process.env.EXPO_PUBLIC_SUPPORT_URL ?? '';
export const isHttps = (url: string) => /^https:\/\/[^\s]+$/i.test(url);
