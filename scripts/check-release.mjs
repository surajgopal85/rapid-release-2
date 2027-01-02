import { readFileSync } from 'node:fs';
const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url)));
const env = process.env;
const errors = [];
if (expo.ios?.entitlements?.['com.apple.developer.healthkit']) {
  for (const key of ['NSHealthShareUsageDescription', 'NSHealthUpdateUsageDescription']) {
    const purpose = expo.ios.infoPlist?.[key];
    if (typeof purpose !== 'string' || !purpose.trim())
      errors.push('Set ios.infoPlist.' + key + ' for HealthKit.');
  }
}
const extensions = expo.extra?.eas?.build?.experimental?.ios?.appExtensions ?? [];
const widgetId = expo.ios?.bundleIdentifier + '.widget';
const widgets = extensions.filter(e => e.targetName === 'JournalWidget' || e.bundleIdentifier === widgetId);
if (widgets.length !== 1 || widgets[0].targetName !== 'JournalWidget' || widgets[0].bundleIdentifier !== widgetId)
  errors.push('Declare JournalWidget exactly once with bundle identifier ' + widgetId + '.');
if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(expo.ios?.bundleIdentifier ?? ''))
  errors.push('Set the registered iOS bundle identifier in app.json.');
if (!/^appl_[a-zA-Z0-9]+$/.test(env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? ''))
  errors.push('Supply the production public RevenueCat iOS SDK key.');
for (const name of ['EXPO_PUBLIC_PRIVACY_URL', 'EXPO_PUBLIC_SUPPORT_URL']) {
  try {
    const url = new URL(env[name]);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !url.hostname.includes('.') ||
      /(^|\.)(example\.(com|org|net)|invalid|localhost|test|local)$/i.test(url.hostname)
    )
      throw new Error();
  } catch {
    errors.push('Set ' + name + ' to a published HTTPS page.');
  }
}
for (const message of errors) console.error(message);
if (errors.length) process.exitCode = 1;
else console.log('Static settings present. Verify live links, offerings and restore on device.');
