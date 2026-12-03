import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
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
    demoEmail: 'ravi.patil@example.com',
    selfRegister: true,
    Icon: Tractor,
  },
  {
    id: 'wholesaler',
    label: 'Wholesaler',
    desc: 'Bulk B2B buyer',
    demoEmail: 'meera.shah@example.com',
    selfRegister: true,
    Icon: Store,
  },
  {
    id: 'deliveryPartner',
    label: 'Delivery Partner',
    desc: 'Fleet & trips',
    demoEmail: 'suresh.yadav@example.com',
    selfRegister: true,
    Icon: Truck,
  },
  {
    id: 'hubManager',
    label: 'Hub Manager',
    desc: 'Verify & dispatch',
    demoEmail: 'anita.deshmukh@example.com',
    selfRegister: false,
    Icon: Warehouse,
  },
  {
    id: 'government',
    label: 'Government Buyer',
    desc: 'Institutional procurement & analytics',
    demoEmail: 'procurement.nashik@example.com',
    selfRegister: false,
    Icon: Landmark,
  },
];

/**
 * Authentication page (`/login` and `/register`) converted from Stitch exports.
 */
export function AgpAuthPage({ initialMode = 'login' }) {
  const navigate = useNavigate();
  const { login, register, enterDemoMode } = useAgpAuth();

  const [mode, setMode] = useState(initialMode);
  const [selectedRole, setSelectedRole] = useState('farmer');
  const [email, setEmail] = useState('ravi.patil@example.com');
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
    if (mode === 'login') {
      setEmail(roleObj.demoEmail);
    }
  }

  function handleSwitchMode(nextMode) {
    setMode(nextMode);
    setErrorMessage('');
    setFieldErrors({});
    if (nextMode === 'register' && !activeRoleObj.selfRegister) {
      setSelectedRole('farmer');
      setEmail('');
    } else if (nextMode === 'register') {
      setEmail('');
    } else {
      setEmail(activeRoleObj.demoEmail);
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
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface">
      {/* Left Hero Panel (Desktop) / Compact Top Agricultural Banner (Mobile) */}
      <section className="lg:col-span-6 relative bg-primary text-on-primary flex flex-col justify-between px-5 py-6 lg:p-10 overflow-hidden">
        <img
          src="/images/hero-farmland.svg"
          alt="Terraced green agricultural farmland"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-md bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Sprout className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="font-headline text-title-lg tracking-tight text-on-primary block">
                AgriProfit
              </span>
              <span className="font-label text-label-sm text-primary-container">
                B2B &amp; B2G Agricultural Commerce
              </span>
            </div>
          </div>
          <span className="lg:hidden px-2.5 py-0.5 rounded-full bg-secondary text-primary-container font-label text-label-sm">
            MVP
          </span>
        </div>

        <div className="relative z-10 max-w-lg flex flex-col gap-4 lg:gap-6 my-6 lg:my-auto lg:py-12">
          <span className="hidden lg:inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-secondary text-on-secondary font-label text-label-md">
            <CheckCircle2 className="w-4 h-4 text-accent" aria-hidden="true" />
            Inspired by e-NAM • B2B/B2G Platform
          </span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-on-primary text-balance">
            Better Markets. Smarter Logistics. Higher Farmer Profits.
          </h1>
          <p className="font-body text-body-md lg:text-body-lg text-primary-container text-pretty">
            Connect directly with verified bulk wholesalers, institutional government buyers,
            regional aggregation hubs, and reliable transport partners across India.
          </p>

          <div className="hidden sm:grid grid-cols-3 gap-4 pt-2">
            <div className="bg-secondary/90 border border-outline/20 rounded-md p-4 flex flex-col gap-1">
              <TrendingUp className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-title text-title-md text-on-secondary">Profit Optimizer</span>
              <span className="font-body text-body-md text-primary-container">
                Compare direct vs hub routes
              </span>
            </div>
            <div className="bg-secondary/90 border border-outline/20 rounded-md p-4 flex flex-col gap-1">
              <Package className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-title text-title-md text-on-secondary">Bulk B2B Trade</span>
              <span className="font-body text-body-md text-primary-container">
                Verified lots in kg &amp; INR
              </span>
            </div>
            <div className="bg-secondary/90 border border-outline/20 rounded-md p-4 flex flex-col gap-1">
              <Truck className="w-5 h-5 text-accent" aria-hidden="true" />
              <span className="font-title text-title-md text-on-secondary">Smart Logistics</span>
              <span className="font-body text-body-md text-primary-container">
                First-mile &amp; last-mile jobs
              </span>
            </div>
          </div>
        </div>

        <footer className="hidden lg:flex relative z-10 items-center justify-between text-label-md text-primary-container border-t border-outline/20 pt-4">
          <span>AgriProfit MVP • Currency: INR (₹) • Units: kg</span>
          <span>Not affiliated with e-NAM</span>
        </footer>
      </section>

      {/* Right Auth Form Panel */}
      <section className="lg:col-span-6 flex items-center justify-center px-4 py-6 sm:p-8 lg:p-12 bg-surface">
        <div className="w-full max-w-xl bg-surface-card border border-outline rounded-lg p-5 sm:p-8 shadow-card flex flex-col gap-6">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                {mode === 'register' ? 'Create AgriProfit Account' : 'Sign in to AgriProfit'}
              </h2>
              <p className="font-body text-body-md text-on-surface-muted mt-1">
                {mode === 'register'
                  ? 'Register as a Farmer, Wholesaler or Delivery Partner.'
                  : 'Select a platform role or enter your credentials to continue.'}
              </p>
            </div>

            <div
              className="inline-flex shrink-0 rounded-md bg-surface p-1 border border-outline"
              role="tablist"
              aria-label="Authentication mode"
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
                Sign In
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
                Register
              </button>
            </div>
          </header>

          {/* Role Selection Grid */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface">
              Select your platform role
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Platform role">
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
                    <span className="font-label text-label-lg text-on-surface">{roleObj.label}</span>
                    <span className="font-body text-label-sm text-on-surface-muted">
                      {disabledInReg ? 'Provisioned by TL only' : roleObj.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-error-container text-on-error-container text-body-md font-label"
            >
              {errorMessage}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'register' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Full Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Ravi Patil"
                    className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {fieldErrors.displayName ? (
                    <span className="text-label-sm text-error">{fieldErrors.displayName}</span>
                  ) : null}
                </label>

                <label className="sm:col-span-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">District *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Nashik"
                    className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {fieldErrors.district ? (
                    <span className="text-label-sm text-error">{fieldErrors.district}</span>
                  ) : null}
                </label>

                <label className="sm:col-span-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">State *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Maharashtra"
                    className="min-h-[44px] rounded-md border border-outline bg-surface-card px-3.5 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  {fieldErrors.state ? (
                    <span className="text-label-sm text-error">{fieldErrors.state}</span>
                  ) : null}
                </label>
              </div>
            ) : null}

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Email Address *</span>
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
                Password * {mode === 'register' ? '(min 8 characters)' : ''}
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
                  placeholder="Enter your password"
                  className="min-h-[44px] w-full rounded-md border border-outline bg-surface-card pl-11 pr-12 py-2 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                  ? 'Please wait...'
                  : `${mode === 'register' ? 'Register' : 'Sign in'} as ${activeRoleObj.label}`}
              </span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>

          {/* Explicit Demo Sandbox Mode (never pretends to be live DB) */}
          <div className="pt-4 border-t border-outline flex flex-col gap-3">
            <button
              type="button"
              onClick={handleOpenDemoSandbox}
              className="min-h-[44px] w-full rounded-md border border-outline bg-surface hover:bg-surface-subtle text-on-surface font-label text-label-md flex items-center justify-center gap-2"
            >
              <FlaskConical className="w-4 h-4 text-warning" aria-hidden="true" />
              <span>Preview in Demo Sandbox as {activeRoleObj.label} (Mock Data)</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-label-md text-on-surface-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-secondary" aria-hidden="true" />
                Role-based access control
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                Demo Environment
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
