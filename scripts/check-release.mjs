import { readFileSync } from 'node:fs';
const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url)));
const env = process.env;
const errors = [];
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
