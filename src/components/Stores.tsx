import { isNativePlatform } from '../lib/native';
import appStore from '../stores/app-store.svg';
import googlePlay from '../stores/google-play.png';

/** The stores' own badges, both 40 high here so they match. The App Store's shows once Apple approves the app: set it live then. */
const STORES = [
  { name: 'Download on the App Store', href: 'https://apps.apple.com/app/id6850418415', badge: appStore, width: 120, live: false },
  { name: 'Get it on Google Play', href: 'https://play.google.com/store/apps/details?id=com.borodutch.yawn', badge: googlePlay, width: 134, live: true },
];

/** Not in the apps themselves: they are installed already, and Apple refuses an app that points to another store. */
export function Stores() {
  if (isNativePlatform()) return null;
  return (
    <p className="stores">
      {STORES.filter((store) => store.live).map(({ name, href, badge, width }) => (
        <a key={name} href={href} target="_blank" rel="noreferrer">
          <img src={badge} alt={name} width={width} height={40} />
        </a>
      ))}
    </p>
  );
}
