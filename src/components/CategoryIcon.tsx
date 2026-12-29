import {
  Utensils,
  ShoppingBasket,
  Zap,
  Car,
  HeartPulse,
  GraduationCap,
  ShoppingBag,
  Film,
  Home,
  Wallet,
  MoreHorizontal,
} from 'lucide-react';
import { CATEGORY_MAP } from '../constants';
import type { CategoryId } from '../types';

interface CategoryIconProps {
  category: CategoryId;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-5 h-5' }: CategoryIconProps) {
  const iconName = CATEGORY_MAP[category]?.iconName ?? 'MoreHorizontal';
  switch (iconName) {
    case 'Utensils':
      return <Utensils className={className} />;
    case 'ShoppingBasket':
      return <ShoppingBasket className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} />;
    case 'Film':
      return <Film className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Wallet':
      return <Wallet className={className} />;
    default:
      return <MoreHorizontal className={className} />;
  }
}
