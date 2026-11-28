import Purchases, { type CustomerInfo } from 'react-native-purchases';
import { Platform } from 'react-native';
import { PRICING, REVENUECAT_IOS_KEY } from '../config/branding';

let configured = false;
export function configurePurchases() {
  if (configured) return true;
  if (Platform.OS !== 'ios') return false;
  const key = REVENUECAT_IOS_KEY;
  if (!(key.startsWith('appl_') || (__DEV__ && key.startsWith('test_')))) return false;
  Purchases.configure({apiKey:key});
  configured = true;
  return true;
}
export function hasPremium(info: CustomerInfo | null, now = Date.now()): boolean {
  const entitlement = info?.entitlements.active[PRICING.entitlement];
  if (!entitlement?.isActive) return false;
  if (entitlement.expirationDate === null) return true;
  const expiry = Date.parse(entitlement.expirationDate);
  return Number.isFinite(expiry) && expiry > now;
}
