import { isNativePlatform } from '../lib/native';

/** Plain words in the app's own style: the official badges are black slabs, and Apple's logo may only be used inside its badge. */
const STORES = [
  { name: 'App Store', label: 'Download on the App Store', href: 'https://apps.apple.com/app/id6850418415' },
  { name: 'Google Play', label: 'Get it on Google Play', href: 'https://play.google.com/store/apps/details?id=com.borodutch.yawn' },
];

/** Not in the apps themselves: they are installed already, and Apple refuses an app that points to another store. */
export function Stores() {
  if (isNativePlatform()) return null;
  return (
    <p className="stores">
      {STORES.map(({ name, label, href }) => (
        <a key={name} href={href} target="_blank" rel="noreferrer" aria-label={label}>
          {name}
        </a>
      ))}
    </p>
  );
}
