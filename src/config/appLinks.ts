export const APP_GITHUB_REPO_URL = 'https://github.com/saeedjmza/Rock-Tunneling-Suite';
export const APP_GITHUB_RELEASES_URL = 'https://github.com/saeedjmza/Rock-Tunneling-Suite/releases/latest';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';

export const toPersianDigits = (input: string): string =>
  input.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);

export const getVersionLabel = (isFa: boolean, style: 'short' | 'full' = 'short'): string => {
  if (style === 'full') {
    return isFa ? `ورژن ${toPersianDigits(APP_VERSION)}` : `Version ${APP_VERSION}`;
  }
  return isFa ? `ورژن ${toPersianDigits(APP_VERSION)}` : `v${APP_VERSION}`;
};
