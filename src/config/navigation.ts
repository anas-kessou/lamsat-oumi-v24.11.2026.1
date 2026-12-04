import { Heart, History, Home, LayoutGrid, PackagePlus, type LucideIcon } from 'lucide-react';

export type PrimaryNavKey = 'home' | 'catalog' | 'assortment' | 'favorites' | 'history';

export interface PrimaryNavItem {
  key: PrimaryNavKey;
  to: string;
  icon: LucideIcon;
  exact?: boolean;
}

/**
 * Single source of truth for the application's five primary navigation destinations,
 * shared by desktop top navigation and mobile/tablet bottom navigation.
 */
export const PRIMARY_NAV_ITEMS: readonly PrimaryNavItem[] = [
  { key: 'home', to: '/', icon: Home, exact: true },
  { key: 'catalog', to: '/catalog', icon: LayoutGrid },
  { key: 'assortment', to: '/assortment', icon: PackagePlus },
  { key: 'favorites', to: '/favorites', icon: Heart },
  { key: 'history', to: '/history', icon: History },
];
