import { AgpLanguageSelect, useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  Landmark,
  Lock,
  Mail,
  Package,
  ShieldCheck,
  Sprout,
  Store,
  Tractor,
  TrendingUp,
  Truck,
  Warehouse,
} from 'lucide-react';
import { useAgpAuth } from '../hooks/useAgpAuth.js';
import { agpRoleHomePath } from '../utils/agpFormatters.js';

const AGP_AUTH_ROLES = [
  {
    id: 'farmer',
    label: 'Farmer',
    desc: 'Sell & optimize',
    selfRegister: true,
    Icon: Tractor,
  },
  {
    id: 'wholesaler',
    label: 'Wholesaler',
    desc: 'Bulk B2B buyer',
    selfRegister: true,
    Icon: Store,
  },
  {
    id: 'deliveryPartner',
    label: 'Delivery Partner',
    desc: 'Fleet & trips',
    selfRegister: true,
    Icon: Truck,
  },
  {
    id: 'hubManager',
    label: 'Hub Manager',
    desc: 'Verify & dispatch',
    selfRegister: false,
    Icon: Warehouse,
  },
  {
    id: 'government',
    label: 'Government Buyer',
    desc: 'Institutional procurement & analytics',
    selfRegister: false,
    Icon: Landmark,
  },
];

/**
 * Authentication page (`/login` and `/register`) converted from Stitch exports.
 */
export function AgpAuthPage({ initialMode = 'login' }) {
  const { t } = useAgpTranslation();
  const navigate = useNavigate();
  const { login, register, enterDemoMode } = useAgpAuth();

  const [mode, setMode] = useState(initialMode);
  const [selectedRole, setSelectedRole] = useState('farmer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register-only fields
  const [displayName, setDisplayName] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const activeRoleObj = AGP_AUTH_ROLES.find((r) => r.id === selectedRole) || AGP_AUTH_ROLES[0];

  function handleSelectRole(roleObj) {
    setSelectedRole(roleObj.id);
    setErrorMessage('');
    setFieldErrors({});
  }

  function handleSwitchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage('');
    setFieldErrors({});
    if (nextMode === 'register' && !activeRoleObj.selfRegister) {
      setSelectedRole('farmer');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      let signedInUser;
      if (mode === 'register') {
        signedInUser = await register({
          email: email.trim(),
          password,
          role: selectedRole,
          displayName: displayName.trim(),
          district: district.trim(),
          state: stateName.trim(),
        });
      } else {
        signedInUser = await login({
          email: email.trim(),
          password,
        });
      }
      navigate(agpRoleHomePath(signedInUser.role), { replace: true });
    } catch (err) {
      setErrorMessage(err?.message || 'Authentication failed. Please verify your details.');
      if (err?.fields) {
        setFieldErrors(err.fields);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleOpenDemoSandbox() {
    const demoUser = enterDemoMode(selectedRole);
    navigate(agpRoleHomePath(demoUser.role), { replace: true });
  }

  return (
    <main className="relative min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface">
      {mode === 'login' && (
        <a
          href="https://drive.google.com/uc?export=download&id=1BVTPfm5OhN6neWCPan4P-FIe2M66lMBd"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-5 top-6 z-20 inline-flex min-h-[44px] max-w-32 items-center gap-1.5 rounded-md border border-outline bg-surface-card px-2.5 font-label text-label-sm text-primary transition-colors hover:bg-primary-container sm:max-w-none sm:gap-2 sm:px-3 sm:text-label-md lg:right-8 lg:top-8"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('Download App')}
        </a>
      )}
      {/* Left Hero Panel (Desktop) / Compact Top Agricultural Banner (Mobile) */}
      <section className="lg:col-span-6 relative bg-primary text-on-primary flex flex-col justify-between px-5 py-6 lg:p-10 overflow-hidden">
        <img
          src="/images/hero-farmland.svg"
          alt={t("Terraced green agricultural farmland")}
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />

        <div className={`relative z-10 flex items-center justify-between gap-3 ${mode === 'login' ? 'pr-36 sm:pr-44 lg:pr-0' : ''}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-md bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Sprout className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="font-headline text-title-lg tracking-tight text-on-primary block">
                AgriProfit
              </span>
              <span className="font-label text-label-sm text-primary-container">
                {t("B2B & B2G Agricultural Commerce")}
              </span>
            </div>
          </div>
          {mode !== 'login' && (
            <span className="lg:hidden px-2.5 py-0.5 rounded-full bg-secondary text-primary-container font-label text-label-sm">
              MVP
            </span>
          )}
        </div>

        <div className="relative z-10 max-w-lg flex flex-col gap-4 lg:gap-6 my-6 lg:my-auto lg:py-12">
          <span className="hidden lg:inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-secondary text-on-secondary font-label text-label-md">
            <CheckCircle2 className="w-4 h-4 text-accent" aria-hidden="true" />
            {t("Inspired by e-NAM • B2B/B2G Platform")}
          </span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-primary text-balance">
            {t("Better Markets. Smarter Logistics. Higher Farmer Profits.")}
          </h1>
          <p className="font-body text-body-md lg:text-body-lg text-primary-container text-pretty">
            {t("Connect directly with verified bulk wholesalers, institutional government buyers, regional aggregation hubs, and reliable transport partners across India.")}
          </p>

          <div className="hidden sm:grid grid-cols-3 gap-4 pt-2">
            <div className="bg-secondary/90 border border-outline/20 rounded-md p-4 flex flex-col gap-1">
              <TrendingUp className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-title text-title-md text-on-secondary">{t("Profit Optimizer")}</span>
              <span className="font-body text-body-md text-primary-container">
                {t("Compare direct vs hub routes")}
              </span>
            </div>
            <div className="bg-secondary/90 border border-outline/20 rounded-md p-4 flex flex-col gap-1">
              <Package className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-title text-title-md text-on-secondary">{t("Bulk B2B Trade")}</span>
              <span className="font-body text-body-md text-primary-container">
                {t("Verified lots in kg & INR")}
              </span>
            </div>
            <div className="bg-secondary/90 border border-outline/20 rounded-md p-4 flex flex-col gap-1">
              <Truck className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-title text-title-md text-on-secondary">{t("Smart Logistics")}</span>
              <span className="font-body text-body-md text-primary-container">
                {t("First-mile & last-mile jobs")}
              </span>
            </div>
          </div>
        </div>

        <footer className="hidden lg:flex relative z-10 items-center justify-between text-label-md text-primary-container border-t border-outline/20 pt-4">
          <span>{t("AgriProfit MVP • Currency: INR (₹) • Units: kg")}</span>
          <span>{t("Not affiliated with e-NAM")}</span>
        </footer>
      </section>

      {/* Right Auth Form Panel */}
      <section className={`lg:col-span-6 flex items-center justify-center px-4 py-6 sm:p-8 lg:p-12 bg-surface ${mode === 'login' ? 'lg:pt-24' : ''}`}>
        <div className="w-full max-w-xl bg-surface-card border border-outline rounded-lg p-5 sm:p-8 shadow-card flex flex-col gap-6">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                {mode === 'demo' ? t("Demo Sandbox") : mode === 'register' ? t("Create AgriProfit Account") : t("Sign in to AgriProfit")}
              </h2>
              <p className="font-body text-body-md text-on-surface-muted mt-1">
                {mode === 'demo'
                  ? t("Choose a role to explore with sample data.")
                  : mode === 'register'
                    ? t("Register as a Farmer, Wholesaler or Delivery Partner.")
                    : t("Enter your email and password to continue.")}
              </p>
            </div>

            {mode === 'demo' ? (
              <Link to="/login" className="min-h-[44px] inline-flex items-center underline">{t("Back to sign in")}</Link>
            ) : <div
              className="inline-flex shrink-0 rounded-md bg-surface p-1 border border-outline"
              role="tablist"
              aria-label={t("Authentication mode")}
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => handleSwitchMode('login')}
                className={`min-h-[44px] px-4 whitespace-nowrap rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change ${
                  mode === 'login'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {t("Sign In")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => handleSwitchMode('register')}
                className={`min-h-[44px] px-4 whitespace-nowrap rounded-DEFAULT font-label text-label-lg transition-colors duration-state-change ${
                  mode === 'register'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {t("Register")}
              </button>
            </div>}
            <AgpLanguageSelect />
          </header>

          {mode !== 'login' ? <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface">
              {t("Select your platform role")}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label={t("Platform role")}>
              {AGP_AUTH_ROLES.map((roleObj) => {
                const isSelected = selectedRole === roleObj.id;
                const Icon = roleObj.Icon;
                const disabledInReg = mode === 'register' && !roleObj.selfRegister;
                return (
                  <button
                    key={roleObj.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={disabledInReg}
                    onClick={() => handleSelectRole(roleObj)}
                    className={`min-h-[44px] text-left p-3 rounded-md flex flex-col gap-1 transition-colors duration-state-change ${
                      roleObj.id === 'government' ? 'col-span-2 sm:col-span-2' : ''
                    } ${
                      isSelected
                        ? 'border-2 border-primary bg-primary-container/40'
                        : 'border border-outline bg-surface-card hover:bg-surface-subtle'
                    } ${disabledInReg ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <Icon
                        className={`w-5 h-5 ${isSelected ? 'text-primary' : 'text-secondary'}`}
                        aria-hidden="true"
                      />
                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-primary" aria-hidden="true" />
                      ) : null}
                    </div>
                    <span className="font-label text-label-lg text-on-surface">{t(roleObj.label)}</span>
                    <span className="font-body text-label-sm text-on-surface-muted">
                      {disabledInReg ? t("Provisioned by TL only") : t(roleObj.desc)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div> : null}

          {errorMessage ? (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-error-container text-on-error-container text-body-md font-label"
            >
              {errorMessage}
            </div>
          ) : null}

          {mode !== 'demo' ? <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'register' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">{t("Full Name *")}</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={t("e.g. Ravi Patil")}
                    className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {fieldErrors.displayName ? (
                    <span className="text-label-sm text-error">{fieldErrors.displayName}</span>
                  ) : null}
                </label>

                <label className="sm:col-span-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">{t("District *")}</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={t("e.g. Nashik")}
                    className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {fieldErrors.district ? (
                    <span className="text-label-sm text-error">{fieldErrors.district}</span>
                  ) : null}
                </label>

                <label className="sm:col-span-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">{t("State *")}</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder={t("Maharashtra")}
                    className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {fieldErrors.state ? (
                    <span className="text-label-sm text-error">{fieldErrors.state}</span>
                  ) : null}
                </label>
              </div>
            ) : null}

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">{t("Email Address *")}</span>
              <div className="relative flex items-center">
                <Mail
                  className="w-5 h-5 text-on-surface-muted absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="min-h-[44px] w-full rounded-md border border-outline bg-surface-card pl-11 pr-3.5 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              {fieldErrors.email ? (
                <span className="text-label-sm text-error">{fieldErrors.email}</span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                {t("Password *") + " "}{mode === 'register' ? t("(min 8 characters)") : ''}
              </span>
              <div className="relative flex items-center">
                <Lock
                  className="w-5 h-5 text-on-surface-muted absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("Enter your password")}
                  className="min-h-[44px] w-full rounded-md border border-outline bg-surface-card pl-11 pr-12 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t("Hide password") : t("Show password")}
                  className="absolute right-1 min-h-[44px] min-w-[44px] flex items-center justify-center text-on-surface-muted hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <span className="text-label-sm text-error">{fieldErrors.password}</span>
              ) : null}
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 min-h-[48px] w-full rounded-md bg-accent text-on-accent font-label text-label-lg hover:bg-accent-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>
                {isSubmitting
                  ? t("Please wait...")
                  : mode === 'register'
                    ? t("{arg0} as {arg1}", { arg0: t("Register"), arg1: t(activeRoleObj.label) })
                    : t("Sign In")}
              </span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </form> : null}

          {/* Explicit Demo Sandbox Mode (never pretends to be live DB) */}
          <div className="pt-4 border-t border-outline flex flex-col gap-3">
            {mode === 'demo' ? (
              <button
                type="button"
                onClick={handleOpenDemoSandbox}
                className="min-h-[44px] w-full rounded-md bg-accent text-on-accent font-label text-label-md flex items-center justify-center gap-2"
              >
                <FlaskConical className="w-4 h-4" aria-hidden="true" />
                <span>{t("{arg0} as {arg1}", { arg0: t("Open Demo Sandbox"), arg1: t(activeRoleObj.label) })}</span>
              </button>
            ) : (
              <Link
                to="/demo"
                className="min-h-[44px] w-full rounded-md border border-outline bg-surface hover:bg-surface-subtle font-label text-label-md flex items-center justify-center gap-2"
              >
                <FlaskConical className="w-4 h-4 text-warning" aria-hidden="true" />
                <span>{t("Open Demo Sandbox")}</span>
              </Link>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-label-md text-on-surface-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-secondary" aria-hidden="true" />
                {t("Role-based access control")}
              </span>
              {mode === 'demo' ? <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                {t("Demo Environment")}
              </span> : null}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
