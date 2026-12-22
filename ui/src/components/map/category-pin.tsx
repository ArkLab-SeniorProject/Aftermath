import type { NearbyResourceCategory } from '../../generated';
import { CATEGORIES } from './categories';

// Round category icon from the Figma "Map pins" component: 40 px circle, 2 px ring,
// light tint inside, icon in the ring color. Used in the list rows and the details header.
// (The map markers are drawn by pinHtml() in resource-map.tsx with the same values.)
export function CategoryPin({ category }: { category: NearbyResourceCategory }) {
  const { icon, iconSize, pinFill, pinBorder } = CATEGORIES[category];
  return (
    <span
      aria-hidden='true'
      style={{
        width: 40,
        height: 40,
        flexShrink: 0,
        boxSizing: 'border-box',
        borderRadius: 20,
        border: `2px solid ${pinBorder}`,
        backgroundColor: pinFill,
        color: pinBorder,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <span className='material-symbols-outlined' style={{ fontSize: iconSize }}>
        {icon}
      </span>
    </span>
  );
}

export default CategoryPin;
