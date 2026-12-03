import { AgpLanguageSelect, useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Briefcase,
  ClipboardList,
  FlaskConical,
  Home,
  Landmark,
  LogOut,
  MapPin,
  Menu,
  Package,
  Sprout,
  Store,
  TrendingUp,
  Truck,
  User,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import {
  AGP_ROLE_META,
  agpGetInitials,
  agpRoleLabel,
} from '../utils/agpFormatters.js';
import { agpGetRoleNavigation } from '../utils/agpNavigation.js';
import { AgpSourceBadge } from '../components/AgpSourceBadge.jsx';

const AGP_ICON_MAP = {
  home: Home,
  package: Package,
  orders: ClipboardList,
  trending: TrendingUp,
  samples: FlaskConical,
  profile: User,
  store: Store,
  briefcase: Briefcase,
  truck: Truck,
  wallet: Wallet,
  warehouse: Warehouse,
  landmark: Landmark,
};

/**
 * Unified responsive AgriProfit application shell (`AgpAppShell`).
 * - Desktop (>=1024px): fixed 240px forest-green sidebar + 64px top header + fluid 1200px workspace.
 * - Mobile (<1024px): 56px forest-green top header + single-column content + 4-action bottom nav + More drawer.
 */
export function AgpAppShell({
  user,
  navigation,
  pageTitle,
  pageSubtitle,
  headerAction,
  dataSource = 'live',
  onLogout,
  children,
}) {
  const { t } = useAgpTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const navItems = navigation || agpGetRoleNavigation(user?.role);
  const mobilePrimaryItems = navItems.filter((item) => item.primaryMobile).slice(0, 4);
  const roleMeta = AGP_ROLE_META[user?.role] || {};

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Desktop 240px Sidebar */}
      <aside className="hidden lg:flex w-sidebar-width shrink-0 min-h-screen bg-primary text-on-primary flex-col justify-between p-5 border-r border-secondary sticky top-0 h-screen overflow-y-auto">
        <div className="flex flex-col gap-7">
          <Link to={roleMeta.homePath || '/app'} className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-md bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Sprout className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="font-headline text-title-lg text-on-primary block leading-tight">
                AgriProfit
              </span>
              <span className="font-label text-label-sm text-accent truncate block">
                {t(roleMeta.portalTitle || 'B2B / B2G Platform')}
              </span>
            </div>
          </Link>

          <nav aria-label={t("{arg0} navigation", { arg0: t(agpRoleLabel(user?.role)) })} className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = AGP_ICON_MAP[item.icon] || Home;
              return (
                <NavLink
                  key={item.key}
                  to={item.to}
                  end={item.key === 'home' || item.to === '/app/farmer' || item.to === '/app/delivery' || item.to === '/app/hub' || item.to === '/app/government' || item.to === '/app/wholesaler'}
                  className={({ isActive }) =>
                    `min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change ${
                      isActive
                        ? 'bg-secondary text-on-secondary'
                        : 'text-primary-container hover:bg-secondary/60'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-5 h-5 shrink-0 ${isActive ? 'text-accent' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{t(item.desktopLabel || item.label)}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <div className="bg-secondary rounded-lg p-4 flex flex-col gap-2">
            <span className="font-label text-label-md text-accent">
              {user?.role === 'deliveryPartner'
                ? t("Vehicle Status")
                : user?.role === 'farmer'
                  ? t("Profit Tip")
                  : 'AgriProfit MVP'}
            </span>
            <p className="font-body text-body-md text-primary-container">
              {user?.role === 'deliveryPartner'
                ? `${user?.profile?.vehicleType || t('Set vehicle in Profile')} • ${
                    user?.profile?.capacityKg ? `${user.profile.capacityKg} ${t('kg')}` : t('Capacity unset')
                  }`
                : user?.role === 'farmer'
                  ? t("Compare direct vs hub routes before confirming an order.")
                  : t("INR (₹) • Integer kg • Verified B2B/B2G transactions.")}
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] w-full rounded-md border border-secondary bg-secondary/40 hover:bg-secondary text-primary-container font-label text-label-md flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{t("Sign Out")}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-surface-card border-b border-outline px-6 items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {pageTitle}
            </h1>
            {user?.district ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface text-on-surface-muted font-label text-label-md border border-outline shrink-0">
                <MapPin className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                {user.district}, {user.state}
              </span>
            ) : null}
            <AgpSourceBadge
              source={dataSource}
              isSimulated={dataSource === 'demo-mock'}
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction}
            <AgpLanguageSelect />
            <Link
              to="/app/profile"
              className="flex items-center gap-2.5 pl-3 border-l border-outline hover:opacity-90 min-h-[44px]"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="w-10 h-10 rounded-full object-cover border border-outline"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center">
                  {agpGetInitials(user?.displayName)}
                </div>
              )}
              <div className="leading-tight">
                <span className="font-label text-label-lg text-on-surface block">
                  {user?.displayName}
                </span>
                <span className="font-body text-label-sm text-on-surface-muted">
                  {t(agpRoleLabel(user?.role))}
                </span>
              </div>
            </Link>
          </div>
        </header>

        {/* Mobile Compact Top Header (<1024px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-primary text-on-primary px-4 flex items-center justify-between gap-3">
          <Link to={roleMeta.homePath || '/app'} className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-DEFAULT bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="font-headline text-title-md text-on-primary block leading-none truncate">
                {pageTitle}
              </span>
              <span className="font-label text-label-sm text-primary-container truncate block">
                {pageSubtitle || `${user?.district || 'AgriProfit'} • ${dataSource === 'demo-mock' ? 'Demo Mock' : 'Live'}`}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/app/profile"
              aria-label={t("{name} – Open profile", { name: user?.avatarUrl ? user.displayName : agpGetInitials(user?.displayName) })}
              className="w-11 h-11 flex items-center justify-center"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="w-9 h-9 rounded-full object-cover border border-accent"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-accent text-on-accent font-label text-label-md flex items-center justify-center">
                  {agpGetInitials(user?.displayName)}
                </div>
              )}
            </Link>
          </div>
          <AgpLanguageSelect className="shrink-0 min-w-0 max-w-24" />
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 pb-28 lg:pb-8 max-w-[1200px] w-full mx-auto flex flex-col gap-6">
          {/* Mobile data source notice + header action when on small screen */}
          <div className="lg:hidden flex flex-wrap items-center justify-between gap-2">
            <AgpSourceBadge
              source={dataSource}
              isSimulated={dataSource === 'demo-mock'}
            />
            {headerAction}
          </div>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (4 Primary + More Drawer) */}
      <nav
        aria-label={t("Mobile navigation")}
        className="lg:hidden fixed bottom-0 inset-x-0 h-16 bg-surface-card border-t border-outline z-40 grid grid-cols-5"
      >
        {mobilePrimaryItems.map((item) => {
          const Icon = AGP_ICON_MAP[item.icon] || Home;
          return (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.key === 'home' || item.to === '/app/farmer' || item.to === '/app/delivery' || item.to === '/app/hub' || item.to === '/app/government' || item.to === '/app/wholesaler'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 font-label text-label-sm min-h-[44px] ${
                  isActive ? 'text-primary' : 'text-on-surface-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-on-surface-muted'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-full px-1">{t(item.label)}</span>
                </>
              )}
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => setIsMoreOpen(true)}
          aria-expanded={isMoreOpen}
          className="flex flex-col items-center justify-center gap-0.5 text-on-surface-muted font-label text-label-sm min-h-[44px]"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
          <span>{t("More")}</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {isMoreOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-primary/50 flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label={t("More navigation routes")}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsMoreOpen(false);
          }}
        >
          <div className="bg-surface-card w-full rounded-t-xl border-t border-outline p-5 flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-outline pb-3">
              <div>
                <h2 className="font-headline text-title-lg text-on-surface">
                  {user?.displayName}
                </h2>
                <p className="font-body text-label-md text-on-surface-muted">
                  {t(agpRoleLabel(user?.role))} • {user?.district}, {user?.state}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                aria-label={t("Close menu")}
                className="min-h-[44px] min-w-[44px] rounded-full hover:bg-surface flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const Icon = AGP_ICON_MAP[item.icon] || Home;
                return (
                  <NavLink
                    key={item.key}
                    to={item.to}
                    onClick={() => setIsMoreOpen(false)}
                    className={({ isActive }) =>
                      `min-h-[44px] px-4 rounded-md flex items-center gap-3 font-label text-label-lg ${
                        isActive
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface text-on-surface hover:bg-surface-subtle'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span>{t(item.desktopLabel || item.label)}</span>
                  </NavLink>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMoreOpen(false);
                onLogout?.();
              }}
              className="min-h-[44px] w-full rounded-md bg-error-container text-on-error-container font-label text-label-lg flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
              <span>{t("Sign Out")}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
