/** Plain words in the app's own style: the official badges are black slabs, and Apple's logo may only be used inside its badge. */
const STORES = [
  ['App Store', 'https://apps.apple.com/app/id6850418415'],
  ['Google Play', 'https://play.google.com/store/apps/details?id=com.borodutch.yawn'],
];

export function Stores() {
  return (
    <p className="stores">
      {STORES.map(([name, href]) => (
        <a key={name} href={href} target="_blank" rel="noreferrer">
          {name}
        </a>
      ))}
    </p>
  );
}
