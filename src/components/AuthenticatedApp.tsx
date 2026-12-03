'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Clock,
  ClipboardList,
  LogOut,
  Menu,
  PackagePlus,
  Radio,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AuthProvider } from '../contexts/AuthContext';
import { StoreSettingsProvider } from '../contexts/StoreSettingsContext';
import { useAuth } from '../contexts/useAuth';
import { useStoreSettings } from '../contexts/useStoreSettings';
import { useThemeLang } from '../contexts/useThemeLang';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { isAdminRole, type Product, type ReceiptModalData } from '../types/pos';
import { APP_VERSION, STORE_INFO, formatErrorMessage } from '../utils/format';
import AlphosLogo from './AlphosLogo';
import LoginPage from './LoginPage';
import OnboardingGuide from './OnboardingGuide';
import SubscriptionBanner from './SubscriptionBanner';
import ThemeLangToggles from './ThemeLangToggles';
import ErrorBoundary from './ErrorBoundary';

const PosCashier = dynamic(() => import('./PosCashier'), { ssr: false });
const PriceChecker = dynamic(() => import('./PriceChecker'), { ssr: false });
const InventoryManager = dynamic(() => import('./InventoryManager'), { ssr: false });
const ReportsView = dynamic(() => import('./ReportsView'), { ssr: false });
const ShiftManager = dynamic(() => import('./ShiftManager'), { ssr: false });
const StockRequestPanel = dynamic(() => import('./StockRequestPanel'), { ssr: false });
const OwnerLiveMonitor = dynamic(() => import('./OwnerLiveMonitor'), { ssr: false });
const OwnerShifts = dynamic(() => import('./OwnerShifts'), { ssr: false });
const StaffManager = dynamic(() => import('./StaffManager'), { ssr: false });
const StoreSettingsForm = dynamic(() => import('./StoreSettingsForm'), { ssr: false });
const ReceiptModal = dynamic(() => import('./ReceiptModal'), { ssr: false });
const SoftwareUpdatesModal = dynamic(() => import('./SoftwareUpdatesModal'), { ssr: false });
const SuperadminHub = dynamic(() => import('./SuperadminHub').then(m => m.SuperadminHub), { ssr: false });
const VisualAnalytics = dynamic(() => import('./VisualAnalytics').then(m => m.VisualAnalytics), { ssr: false });
const SmartNotificationCenter = dynamic(() => import('./SmartNotificationCenter').then(m => m.SmartNotificationCenter), { ssr: false });

interface TabItem {
  id: string;
  label: string;
  icon: LucideIcon;
  isLive?: boolean;
}

async function queryProducts(): Promise<{ data: Product[]; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [], error: 'Supabase belum dikonfigurasi di file .env.' };
  }
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('name', { ascending: true });
  if (error) {
    return { data: [], error: `Gagal memuat produk: ${formatErrorMessage(error)}` };
  }
  return { data: (data as Product[]) || [], error: '' };
}

export function AuthenticatedAppContent() {
  const { session, profile, activeShift, loading: authLoading, signOut } = useAuth();
  const { settings } = useStoreSettings();
  const { dict, lang, theme } = useThemeLang();
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [hasOpenedPos, setHasOpenedPos] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState('');
  const [receiptData, setReceiptData] = useState<ReceiptModalData | null>(null);
  const [showUpdatesModal, setShowUpdatesModal] = useState(false);
  const [forcePosView, setForcePosView] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);

  const closeMobileMenu = useCallback((restoreFocus = true) => {
    setMobileMenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        mobileMenuBtnRef.current?.focus();
      });
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileMenu(true);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen, closeMobileMenu]);

  const isOwner = isAdminRole(profile?.role);

  const kasirTabs: TabItem[] = [
    { id: 'pos', label: dict.tabs.pos, icon: ShoppingBag },
    { id: 'price', label: dict.tabs.price, icon: Tag },
    { id: 'shift', label: dict.tabs.shift, icon: Clock },
    { id: 'stock_requests', label: dict.tabs.stockRequests, icon: PackagePlus },
    { id: 'reports', label: dict.tabs.reports, icon: BarChart3 },
  ];

  const ownerTabs: TabItem[] = [
    { id: 'live', label: dict.tabs.live, icon: Radio, isLive: true },
    { id: 'analytics', label: dict.tabs.analytics, icon: TrendingUp },
    { id: 'reports', label: dict.tabs.ownerReports, icon: BarChart3 },
    { id: 'inventory', label: dict.tabs.inventory, icon: Boxes },
    { id: 'owner_shifts', label: dict.tabs.ownerShifts, icon: ClipboardList },
    { id: 'staff', label: dict.tabs.staff, icon: Users },
    { id: 'settings', label: dict.tabs.settings, icon: Settings },
    { id: 'pos', label: dict.tabs.ownerPos, icon: ShoppingBag },
  ];

  const tabs = isOwner ? ownerTabs : kasirTabs;
  const defaultTab = isOwner ? 'live' : 'pos';
  const allowedTabIds = isOwner
    ? [...ownerTabs.map((t) => t.id), 'shift']
    : kasirTabs.map((t) => t.id);

  const currentTab =
    activeTab && allowedTabIds.includes(activeTab) ? activeTab : defaultTab;

  const refreshProducts = useCallback(async () => {
    setLoadingProducts(true);
    const result = await queryProducts();
    setProducts(result.data);
    setError(result.error);
    setLoadingProducts(false);
  }, []);

  useEffect(() => {
    if (!session?.user?.id || !profile) return;
    let cancelled = false;
    queryProducts().then((result) => {
      if (cancelled) return;
      setProducts(result.data);
      setError(result.error);
      setLoadingProducts(false);
    });
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, profile]);

  if (authLoading) {
    return (
      <div className="login-page">
        <div className="card">
          <p className="muted-text">{dict.loadingSession}</p>
        </div>
      </div>
    );
  }

  if (!session || !profile) {
    return <LoginPage />;
  }

  if (profile.role === 'superadmin' && !forcePosView) {
    return (
      <SuperadminHub
        profile={profile}
        onSignOut={signOut}
        onSwitchToMerchantView={() => setForcePosView(true)}
      />
    );
  }

  const lowStockCount = products.filter((p) => p.stock <= p.min_stock).length;
  const isDevEnv = process.env.NEXT_PUBLIC_APP_ENV !== 'production';
  const roleLabelMap: Record<string, string> = dict.roles;
  const roleLabel = (roleLabelMap[profile.role] || String(profile.role)).toUpperCase();

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="topbar-row">
          <div className="brand">
            <AlphosLogo
              variant={theme === 'dark' ? 'horizontal' : 'light'}
              width={170}
              height={40}
              className="alphos-logo topbar-logo"
            />
            <div className="brand-copy">
              <h1 className="brand-title">
                <span className="brand-store-name">{settings.store_name || STORE_INFO.name}</span>
                {isDevEnv && <span className="env-badge">DEV</span>}
              </h1>
              <span className="muted-text brand-subtitle">
                {dict.appSubtitle} •{' '}
                <button
                  type="button"
                  onClick={() => setShowUpdatesModal(true)}
                  title="Lihat Apa yang Baru di ALPHOS"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  <code>v{APP_VERSION}</code>
                </button>
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <SmartNotificationCenter products={products} isOwner={isOwner} />

            <button
              ref={mobileMenuBtnRef}
              type="button"
              className="mobile-menu-btn"
              aria-label={
                mobileMenuOpen ? dict.mobileNav.closeMenuAria : dict.mobileNav.openMenuAria
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Menu size={20} aria-hidden="true" />
              )}
            </button>

            <div className="user-bar desktop-only-flex">
              <ThemeLangToggles compact />
              <div className="user-meta">
                <span className="user-name">{profile.full_name}</span>
                <span className={`badge ${isOwner ? 'badge-owner' : ''}`}>{roleLabel}</span>
                <span
                  className={`status-pill ${activeShift ? 'status-open' : 'status-closed'}`}
                >
                  {dict.shiftLabel}: {activeShift ? dict.openStatus : dict.closedStatus}
                </span>
              </div>
              {profile.role === 'superadmin' && forcePosView && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setForcePosView(false)}
                  title="Kembali ke Superadmin Hub"
                >
                  <Shield size={14} aria-hidden="true" />
                  <span>{dict.mobileNav.backToSuperadmin}</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={signOut}
                title={dict.logout}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>{dict.logout}</span>
              </button>
            </div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label={dict.navAriaLabel}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`nav-tab ${currentTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.isLive && <span className="live-dot" aria-hidden="true" />}
                {tab.id === 'inventory' && lowStockCount > 0 && (
                  <span className="nav-badge">{lowStockCount}</span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {mobileMenuOpen && (
        <>
          <div
            className="mobile-drawer-backdrop no-print"
            aria-hidden="true"
            onClick={() => closeMobileMenu(true)}
          />
          <aside
            id="mobile-nav-drawer"
            className="mobile-drawer no-print"
            role="dialog"
            aria-modal="true"
            aria-label={dict.mobileNav.menuTitle}
          >
            <div className="mobile-drawer-header">
              <h2 className="mobile-drawer-title">{dict.mobileNav.menuTitle}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => closeMobileMenu(true)}
                aria-label={dict.mobileNav.closeMenuAria}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mobile-drawer-user">
              <span className="mobile-drawer-section-label">{dict.mobileNav.accountLabel}</span>
              <div className="mobile-drawer-user-row">
                <span className="user-name">{profile.full_name}</span>
                <span className={`badge ${isOwner ? 'badge-owner' : ''}`}>{roleLabel}</span>
              </div>
              <div className="mobile-drawer-user-row">
                <span
                  className={`status-pill ${activeShift ? 'status-open' : 'status-closed'}`}
                >
                  {dict.shiftLabel}: {activeShift ? dict.openStatus : dict.closedStatus}
                </span>
              </div>
            </div>

            <nav className="mobile-drawer-nav" aria-label={dict.navAriaLabel}>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`mobile-drawer-tab ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setActiveTab(tab.id);
                      closeMobileMenu(false);
                    }}
                  >
                    <span className="mobile-drawer-tab-main">
                      <Icon size={18} aria-hidden="true" />
                      <span>{tab.label}</span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {tab.isLive && <span className="live-dot" aria-hidden="true" />}
                      {tab.id === 'inventory' && lowStockCount > 0 && (
                        <span className="nav-badge">{lowStockCount}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="mobile-drawer-prefs">
              <span className="mobile-drawer-section-label">{dict.mobileNav.appearanceLabel}</span>
              <ThemeLangToggles />
            </div>

            <div className="mobile-drawer-footer">
              {profile.role === 'superadmin' && forcePosView && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    closeMobileMenu(false);
                    setForcePosView(false);
                  }}
                >
                  <Shield size={15} aria-hidden="true" />
                  <span>{dict.mobileNav.backToSuperadmin}</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  closeMobileMenu(false);
                  signOut();
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>{dict.logout}</span>
              </button>
              <div className="mobile-drawer-version">ALPHOS v{APP_VERSION}</div>
            </div>
          </aside>
        </>
      )}

      <main className={`main-content ${receiptData ? 'no-print' : ''}`}>
        {error && <div className="alert alert-error">{error}</div>}

        {isOwner && (
          <OnboardingGuide
            userId={profile?.id}
            hasCustomStoreName={
              Boolean(settings.store_name && settings.store_name !== STORE_INFO.name)
            }
            productsCount={products.length}
            hasOpenedPos={hasOpenedPos || currentTab === 'pos'}
            isEn={lang === 'en'}
            onNavigate={(tabId) => {
              if (tabId === 'pos') setHasOpenedPos(true);
              setActiveTab(tabId);
            }}
          />
        )}

        <SubscriptionBanner
          profile={profile}
          onOpenBilling={() => setActiveTab('settings')}
        />

        {loadingProducts && products.length === 0 ? (
          <div className="card">
            <p className="muted-text">{dict.loadingStore}</p>
          </div>
        ) : (
          <ErrorBoundary fallbackTitle="Kendala Memuat Menu">
            {currentTab === 'live' && isOwner && (
              <OwnerLiveMonitor onProductsChanged={refreshProducts} />
            )}
            {currentTab === 'analytics' && isOwner && (
              <VisualAnalytics products={products} />
            )}
            {currentTab === 'pos' && (
              <PosCashier
                products={products}
                onProductsChanged={refreshProducts}
                onCheckoutSuccess={(data) => setReceiptData(data)}
                onGoToShift={() => setActiveTab('shift')}
              />
            )}
            {currentTab === 'price' && <PriceChecker products={products} />}
            {currentTab === 'shift' && (
              <ShiftManager onShiftOpened={() => setActiveTab('pos')} />
            )}
            {currentTab === 'stock_requests' && (
              <StockRequestPanel products={products} />
            )}
            {currentTab === 'inventory' && isOwner && (
              <InventoryManager products={products} onProductsChanged={refreshProducts} />
            )}
            {currentTab === 'owner_shifts' && isOwner && <OwnerShifts />}
            {currentTab === 'staff' && isOwner && <StaffManager />}
            {currentTab === 'settings' && isOwner && <StoreSettingsForm />}
            {currentTab === 'reports' && (
              <ReportsView
                products={products}
                onOpenReceipt={(data) => setReceiptData(data)}
              />
            )}
          </ErrorBoundary>
        )}
      </main>

      <ReceiptModal receiptData={receiptData} onClose={() => setReceiptData(null)} />
      {showUpdatesModal && (
        <SoftwareUpdatesModal onClose={() => setShowUpdatesModal(false)} />
      )}
    </div>
  );
}

export default function AuthenticatedApp() {
  return (
    <AuthProvider>
      <StoreSettingsProvider>
        <AuthenticatedAppContent />
      </StoreSettingsProvider>
    </AuthProvider>
  );
}
