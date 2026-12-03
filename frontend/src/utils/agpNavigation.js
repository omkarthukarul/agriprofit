/**
 * Role-based navigation configuration matching docs/DESIGN.md and docs/COMPONENT_CONTRACT.md.
 * Each role provides 4 primary items for the mobile bottom bar plus overflow items
 * surfaced in the desktop sidebar and mobile "More" drawer.
 */

export const AGP_ROLE_NAVIGATION = {
  farmer: [
    { key: 'home', label: 'Home', to: '/app/farmer', icon: 'home', primaryMobile: true },
    { key: 'listings', label: 'Listings', to: '/app/farmer/listings', icon: 'package', primaryMobile: true },
    { key: 'orders', label: 'Orders', to: '/app/farmer/orders', icon: 'orders', primaryMobile: true },
    { key: 'profit', label: 'Profit', to: '/app/farmer/profit', icon: 'trending', primaryMobile: true },
    { key: 'samples', label: 'Samples', to: '/app/samples', icon: 'samples', primaryMobile: false },
    { key: 'profile', label: 'Profile', to: '/app/profile', icon: 'profile', primaryMobile: false },
  ],
  wholesaler: [
    { key: 'home', label: 'Home', to: '/app/wholesaler', icon: 'home', primaryMobile: true },
    { key: 'marketplace', label: 'Market', desktopLabel: 'Marketplace', to: '/app/marketplace', icon: 'store', primaryMobile: true },
    { key: 'orders', label: 'Orders', to: '/app/orders', icon: 'orders', primaryMobile: true },
    { key: 'samples', label: 'Samples', to: '/app/samples', icon: 'samples', primaryMobile: true },
    { key: 'profile', label: 'Profile', to: '/app/profile', icon: 'profile', primaryMobile: false },
  ],
  deliveryPartner: [
    { key: 'home', label: 'Home', to: '/app/delivery', icon: 'home', primaryMobile: true },
    { key: 'jobs', label: 'Jobs', to: '/app/delivery/jobs', icon: 'briefcase', primaryMobile: true },
    { key: 'my-jobs', label: 'My Jobs', to: '/app/delivery/my-jobs', icon: 'truck', primaryMobile: true },
    { key: 'earnings', label: 'Earnings', to: '/app/delivery/earnings', icon: 'wallet', primaryMobile: true },
    { key: 'profile', label: 'Profile', to: '/app/profile', icon: 'profile', primaryMobile: false },
  ],
  hubManager: [
    { key: 'home', label: 'Home', to: '/app/hub', icon: 'home', primaryMobile: true },
    { key: 'incoming', label: 'Incoming', to: '/app/hub/incoming', icon: 'truck', primaryMobile: true },
    { key: 'inventory', label: 'Inventory', to: '/app/hub/inventory', icon: 'warehouse', primaryMobile: true },
    { key: 'dispatch', label: 'Dispatch', to: '/app/hub/dispatch', icon: 'package', primaryMobile: true },
    { key: 'profile', label: 'Profile', to: '/app/profile', icon: 'profile', primaryMobile: false },
  ],
  government: [
    { key: 'home', label: 'Home', to: '/app/government', icon: 'home', primaryMobile: true },
    { key: 'marketplace', label: 'Market', desktopLabel: 'Marketplace', to: '/app/marketplace', icon: 'store', primaryMobile: true },
    { key: 'procurement', label: 'Procure', desktopLabel: 'Procurement', to: '/app/government/procurement', icon: 'landmark', primaryMobile: true },
    { key: 'analytics', label: 'Analytics', to: '/app/government/analytics', icon: 'trending', primaryMobile: true },
    { key: 'orders', label: 'Orders', to: '/app/orders', icon: 'orders', primaryMobile: false },
    { key: 'samples', label: 'Samples', to: '/app/samples', icon: 'samples', primaryMobile: false },
    { key: 'profile', label: 'Profile', to: '/app/profile', icon: 'profile', primaryMobile: false },
  ],
};

export function agpGetRoleNavigation(role) {
  return AGP_ROLE_NAVIGATION[role] || AGP_ROLE_NAVIGATION.farmer;
}
