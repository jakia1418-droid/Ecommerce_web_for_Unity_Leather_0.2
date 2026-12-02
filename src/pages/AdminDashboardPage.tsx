import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import {
  BarChart3,
  Boxes,
  Check,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Percent,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  Settings,
  ShoppingCart,
  Star,
  Table2,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminTab,
  AppRoute,
  CategoryInfo,
  Coupon,
  CustomerProfile,
  ExistingCategoryId,
  HomepageSectionConfig,
  OrderRecord,
  OrderStatus,
  Product,
  ProductColor,
  PromotionalOffer,
  SourcingModel,
  StockStatus,
  StoreSettings,
  VerifiedReview,
} from '../types';
import { FUTURE_CATEGORIES_ROADMAP, formatBdt } from '../data/catalog';
import { auth, db, signInWithGooglePopup, signOutFirebase } from '../lib/firebase';
import { UnityLogo } from '../components/UnityLogo';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import {
  connectGmailWithGoogle,
  createGmailDraft,
  disconnectGmailToken,
  fetchGmailProfile,
  getCachedGmailAccessToken,
  getGmailMessageDetail,
  initGmailAuth,
  listGmailMessages,
  markGmailMessageRead,
  sendGmailMessage,
  trashGmailMessage,
  type GmailMessageDetail,
  type GmailMessageSummary,
  type GmailProfile,
} from '../services/gmailWorkspace';
import {
  buildOrdersSheetRows,
  buildProductsSheetRows,
  createUnityLedgerSpreadsheet,
  getSpreadsheetMetadata,
  listUserSpreadsheets,
  readSheetValues,
  writeSheetValues,
  type SpreadsheetMetadata,
  type SpreadsheetSummary,
} from '../services/sheetsWorkspace';

interface AdminDashboardPageProps {
  initialTab?: AdminTab;
  products: Product[];
  categories: CategoryInfo[];
  homepageSections: HomepageSectionConfig[];
  offers: PromotionalOffer[];
  orders: OrderRecord[];
  coupons: Coupon[];
  reviews: VerifiedReview[];
  settings: StoreSettings;
  onRefreshStorefront: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

const ADMIN_TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview & Sales', icon: LayoutDashboard },
  { id: 'homepage', label: 'Homepage Sections', icon: Layers },
  { id: 'categories', label: 'Featured Categories', icon: FolderTree },
  { id: 'products', label: 'Products & Variants', icon: Package },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'gmail', label: 'Gmail Desk', icon: Mail },
  { id: 'sheets', label: 'Google Sheets Sync', icon: Table2 },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'banners', label: 'Banners & Offers', icon: ImageIcon },
  { id: 'discounts', label: 'Coupons', icon: Percent },
  { id: 'reviews', label: 'Verified Reviews', icon: MessageSquare },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Store, Delivery & Pay', icon: Settings },
];

const ORDER_STATUSES: OrderStatus[] = [
  'Pending Verification',
  'Confirmed',
  'Packed',
  'In Transit',
  'Delivered',
];

const PRESET_COLORS: ProductColor[] = [
  { name: 'Deep Espresso', hex: '#24150F' },
  { name: 'Dark Chocolate', hex: '#382318' },
  { name: 'Charcoal Black', hex: '#252321' },
  { name: 'Warm Chestnut', hex: '#8A522E' },
  { name: 'Tan Cognac', hex: '#B58A4A' },
  { name: 'Warm Tan', hex: '#9D6B3C' },
];

const EU_SIZES = [39, 40, 41, 42, 43, 44, 45];

const DEFAULT_SIZE_STOCK: Record<number, number> = {
  39: 2,
  40: 4,
  41: 5,
  42: 5,
  43: 3,
  44: 2,
};

const STOCK_STATUS_OPTIONS: StockStatus[] = [
  'In Stock — Ready to Ship',
  'Sample — Confirm at Store',
  'Limited Sample Sizes',
  'Verify Availability',
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  initialTab = 'overview',
  products,
  categories,
  homepageSections,
  offers,
  orders: propOrders,
  coupons,
  reviews,
  settings,
  onRefreshStorefront,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [adminAuthBusy, setAdminAuthBusy] = useState(false);
  const [adminProducts, setAdminProducts] = useState<Product[]>(products);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>(propOrders);
  const [adminCustomers, setAdminCustomers] = useState<CustomerProfile[]>([]);
  const [authError, setAuthError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [productError, setProductError] = useState('');

  // Product studio state (create & edit)
  const productFormRef = useRef<HTMLFormElement | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodSku, setProdSku] = useState('UL-BD-101');
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState<ExistingCategoryId>('formal-shoes');
  const [prodSourcingModel, setProdSourcingModel] = useState<SourcingModel>('Unity Leather Own-Brand');
  const [prodPrice, setProdPrice] = useState<number>(1750);
  const [prodOriginalPrice, setProdOriginalPrice] = useState<string>('');
  const [prodStockStatus, setProdStockStatus] = useState<StockStatus>('In Stock — Ready to Ship');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [prodColors, setProdColors] = useState<ProductColor[]>([PRESET_COLORS[0]]);
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#382318');
  const [prodSizes, setProdSizes] = useState<number[]>([39, 40, 41, 42, 43, 44]);
  const [prodSizeStock, setProdSizeStock] = useState<Record<number, number>>(DEFAULT_SIZE_STOCK);
  const [prodDesc, setProdDesc] = useState('');
  const [prodMaterialSpec, setProdMaterialSpec] = useState('Genuine Cow Leather Upper');
  const [prodSoleSpec, setProdSoleSpec] = useState('Cushioned Insole & Durable Outsole');
  const [prodSpecsExtra, setProdSpecsExtra] = useState<{ label: string; value: string }[]>([]);
  const [prodPublished, setProdPublished] = useState(true);
  const [prodNewArrival, setProdNewArrival] = useState(true);
  const [prodBestSeller, setProdBestSeller] = useState(false);
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodIsSample, setProdIsSample] = useState(false);

  // Catalog filter & delete confirmation state
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'live' | 'hidden' | 'sample'>('all');
  const [catalogQuery, setCatalogQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Coupon creation state
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState(10);
  const [couponMin, setCouponMin] = useState(1500);

  // Settings draft
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);

  // Gmail Workspace Desk state (OAuth access token cached strictly in memory)
  const [gmailToken, setGmailToken] = useState<string | null>(() => getCachedGmailAccessToken());
  const [needsGmailAuth, setNeedsGmailAuth] = useState<boolean>(
    () => !getCachedGmailAccessToken()
  );
  const [gmailConnecting, setGmailConnecting] = useState(false);
  const [gmailProfile, setGmailProfile] = useState<GmailProfile | null>(null);
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedGmailMsg, setSelectedGmailMsg] = useState<GmailMessageDetail | null>(null);
  const [gmailSearch, setGmailSearch] = useState('');
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailBusy, setGmailBusy] = useState(false);
  const [gmailError, setGmailError] = useState('');
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [gmailConfirmAction, setGmailConfirmAction] = useState<
    | { type: 'send'; to: string; subject: string; body: string }
    | { type: 'trash'; message: GmailMessageSummary }
    | null
  >(null);

  // Google Sheets Workspace state (uses unified in-memory workspace token)
  const [spreadsheets, setSpreadsheets] = useState<SpreadsheetSummary[]>([]);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState('');
  const [manualSpreadsheetId, setManualSpreadsheetId] = useState('');
  const [spreadsheetMeta, setSpreadsheetMeta] = useState<SpreadsheetMetadata | null>(null);
  const [selectedSheetTab, setSelectedSheetTab] = useState('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [sheetsBusy, setSheetsBusy] = useState(false);
  const [sheetsError, setSheetsError] = useState('');
  const [newLedgerTitle, setNewLedgerTitle] = useState('Unity Leather Catalog & Orders');
  const [sheetsConfirmAction, setSheetsConfirmAction] = useState<
    | {
        type: 'export-products' | 'export-orders';
        spreadsheetId: string;
        spreadsheetTitle: string;
        sheetTitle: string;
        rowCount: number;
      }
    | {
        type: 'import-products';
        sheetTitle: string;
        items: {
          sku: string;
          name: string;
          categoryId: ExistingCategoryId;
          priceBdt: number;
          originalPriceBdt?: number;
          shortDescription: string;
          isPublished: boolean;
          image?: string;
        }[];
      }
    | null
  >(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // The legacy local-JSON admin session is not used by the static AI Studio deployment.
  // Verify administrator access directly against the Firebase Auth identity and /admins/{uid}.
  const adminHeaders = () => ({
    'Content-Type': 'application/json',
  });

  useEffect(() => {
    sessionStorage.removeItem('ul_admin_token');
    let mounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!mounted) return;
      setAuthChecked(false);

      if (!user) {
        setAdminUser(null);
        setAuthenticated(false);
        setAuthChecked(true);
        return;
      }

      try {
        await user.reload();
        const currentUser = auth.currentUser;
        if (!currentUser || !currentUser.emailVerified) {
          throw new Error('Use a Google account with a verified email address.');
        }

        const adminSnapshot = await getDocFromServer(doc(db, 'admins', currentUser.uid));
        if (!adminSnapshot.exists() || adminSnapshot.data()?.active !== true) {
          throw new Error('This Google account is not authorised as an active Unity Leather administrator.');
        }

        if (!mounted) return;
        setAdminUser(currentUser);
        setAuthenticated(true);
        setAuthError('');
      } catch (error) {
        if (auth.currentUser) {
          await signOutFirebase().catch(() => undefined);
        }
        if (!mounted) return;
        setAdminUser(null);
        setAuthenticated(false);
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Unable to verify administrator access. Check your connection and Firebase permissions.'
        );
      } finally {
        if (mounted) setAuthChecked(true);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const handleAdminGoogleSignIn = async () => {
    setAuthError('');
    setAdminAuthBusy(true);
    try {
      await signInWithGooglePopup();
      // onAuthStateChanged performs the server-backed administrator check.
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setAdminAuthBusy(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (_user, token) => {
        setGmailToken(token);
        setNeedsGmailAuth(false);
      },
      () => {
        setGmailToken(null);
        setNeedsGmailAuth(true);
        setGmailProfile(null);
        setGmailMessages([]);
        setSelectedGmailMsg(null);
      }
    );
    return unsubscribe;
  }, []);

  const refreshGmailInbox = async (tokenOverride?: string, queryOverride?: string) => {
    const activeTok = tokenOverride ?? gmailToken;
    if (!activeTok) {
      setNeedsGmailAuth(true);
      return;
    }
    setGmailLoading(true);
    setGmailError('');
    try {
      const [prof, msgs] = await Promise.all([
        fetchGmailProfile(activeTok),
        listGmailMessages(activeTok, queryOverride ?? gmailSearch, 15),
      ]);
      setGmailProfile(prof);
      setGmailMessages(msgs);
    } catch (err: any) {
      const message = err?.message || 'Unable to load Gmail messages.';
      setGmailError(message);
      if (/session expired/i.test(message)) {
        setGmailToken(null);
        setNeedsGmailAuth(true);
      }
    } finally {
      setGmailLoading(false);
    }
  };

  const loadSpreadsheetsList = async (tokenOverride?: string) => {
    const activeTok = tokenOverride ?? gmailToken;
    if (!activeTok) {
      setNeedsGmailAuth(true);
      return;
    }
    setSheetsLoading(true);
    setSheetsError('');
    try {
      const files = await listUserSpreadsheets(activeTok);
      setSpreadsheets(files);
      if (!selectedSpreadsheetId && files.length > 0) {
        await selectSpreadsheetAndLoadTabs(files[0].id, activeTok);
      }
    } catch (err: any) {
      const msg = err?.message || 'Unable to list Google Spreadsheets.';
      setSheetsError(msg);
      if (/session expired/i.test(msg)) {
        setGmailToken(null);
        setNeedsGmailAuth(true);
      }
    } finally {
      setSheetsLoading(false);
    }
  };

  const selectSpreadsheetAndLoadTabs = async (spreadsheetId: string, tokenOverride?: string) => {
    const activeTok = tokenOverride ?? gmailToken;
    if (!activeTok || !spreadsheetId.trim()) return;
    setSheetsLoading(true);
    setSheetsError('');
    try {
      const meta = await getSpreadsheetMetadata(activeTok, spreadsheetId.trim());
      setSelectedSpreadsheetId(meta.spreadsheetId);
      setSpreadsheetMeta(meta);
      const firstTab = meta.sheets[0]?.title || '';
      setSelectedSheetTab(firstTab);
      if (firstTab) {
        const rows = await readSheetValues(activeTok, meta.spreadsheetId, firstTab);
        setSheetRows(rows);
      } else {
        setSheetRows([]);
      }
    } catch (err: any) {
      setSheetsError(err?.message || 'Unable to inspect spreadsheet tabs.');
    } finally {
      setSheetsLoading(false);
    }
  };

  const loadSelectedTabPreview = async (tabTitle: string) => {
    if (!gmailToken || !selectedSpreadsheetId || !tabTitle) return;
    setSelectedSheetTab(tabTitle);
    setSheetsLoading(true);
    setSheetsError('');
    try {
      const rows = await readSheetValues(gmailToken, selectedSpreadsheetId, tabTitle);
      setSheetRows(rows);
    } catch (err: any) {
      setSheetsError(err?.message || 'Unable to read tab values.');
    } finally {
      setSheetsLoading(false);
    }
  };

  const handleConnectGmail = async () => {
    setGmailConnecting(true);
    setGmailError('');
    setSheetsError('');
    try {
      const { accessToken } = await connectGmailWithGoogle();
      setGmailToken(accessToken);
      setNeedsGmailAuth(false);
      await Promise.all([
        refreshGmailInbox(accessToken, ''),
        loadSpreadsheetsList(accessToken),
      ]);
      setStatusMsg('Google Workspace (Gmail & Sheets) connected for this session.');
    } catch (err: any) {
      const msg = err?.message || 'Google Sign-In was cancelled or failed.';
      setGmailError(msg);
      setSheetsError(msg);
    } finally {
      setGmailConnecting(false);
    }
  };

  const prefillEmailFromOrder = (ord: OrderRecord) => {
    const itemsList = (ord.items || [])
      .map(
        (it) =>
          `- ${it.name} (EU ${it.size}, ${it.color?.name || 'Leather'}) x${it.quantity}: ${formatBdt(
            it.priceBdt * it.quantity
          )}`
      )
      .join('\n');
    setComposeTo(ord.email || '');
    setComposeSubject(`Unity Leather Order ${ord.id} — ${ord.status}`);
    setComposeBody(
      `Assalamu Alaikum ${ord.customerName},\n\nThank you for ordering from Unity Leather (${settings.storeAddress}).\n\nOrder ID: ${ord.id}\nStatus: ${ord.status}\nDelivery Method: ${ord.deliveryOption}\nDestination: ${ord.area}, ${ord.district}\n\nItems:\n${itemsList}\n\nTotal Payable: ${formatBdt(ord.totalBdt)} (${ord.paymentMethod})\n\nFor sizing or dispatch assistance, call ${settings.storePhone}.\n\nRegards,\nUnity Leather Barishal Team`
    );
    setActiveTab('gmail');
  };

  const allAdminProducts = useMemo(
    () => (adminProducts.length > 0 ? adminProducts : products),
    [adminProducts, products]
  );

  const liveProductsCount = useMemo(
    () => allAdminProducts.filter((p) => p.isPublished !== false).length,
    [allAdminProducts]
  );

  const hiddenProductsCount = useMemo(
    () => allAdminProducts.filter((p) => p.isPublished === false).length,
    [allAdminProducts]
  );

  const sampleProductsCount = useMemo(
    () => allAdminProducts.filter((p) => p.isSampleListing).length,
    [allAdminProducts]
  );

  const filteredCatalogProducts = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return allAdminProducts.filter((p) => {
      if (catalogFilter === 'live' && p.isPublished === false) return false;
      if (catalogFilter === 'hidden' && p.isPublished !== false) return false;
      if (catalogFilter === 'sample' && !p.isSampleListing) return false;
      if (q) {
        const hay = `${p.sku} ${p.name} ${p.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allAdminProducts, catalogFilter, catalogQuery]);

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdSku(`UL-BD-${Math.floor(100 + Math.random() * 899)}`);
    setProdName('');
    setProdCategoryId('formal-shoes');
    setProdSourcingModel('Unity Leather Own-Brand');
    setProdPrice(1750);
    setProdOriginalPrice('');
    setProdStockStatus('In Stock — Ready to Ship');
    setProdImages([]);
    setImageUrlInput('');
    setProdColors([PRESET_COLORS[0]]);
    setProdSizes([39, 40, 41, 42, 43, 44]);
    setProdSizeStock(DEFAULT_SIZE_STOCK);
    setProdDesc('');
    setProdMaterialSpec('Genuine Cow Leather Upper');
    setProdSoleSpec('Cushioned Insole & Durable Outsole');
    setProdSpecsExtra([]);
    setProdPublished(true);
    setProdNewArrival(true);
    setProdBestSeller(false);
    setProdFeatured(true);
    setProdIsSample(false);
    setProductError('');
  };

  const startEditingProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdSku(p.sku);
    setProdName(p.name);
    setProdCategoryId(p.categoryId);
    setProdSourcingModel(p.sourcingModel);
    setProdPrice(p.priceBdt);
    setProdOriginalPrice(p.originalPriceBdt ? String(p.originalPriceBdt) : '');
    setProdStockStatus(p.stockStatus);
    setProdImages(Array.isArray(p.images) ? [...p.images] : []);
    setProdColors(p.colors && p.colors.length > 0 ? [...p.colors] : [PRESET_COLORS[0]]);
    setProdSizes(p.sizes && p.sizes.length > 0 ? [...p.sizes] : [39, 40, 41, 42, 43, 44]);
    setProdSizeStock({ ...(p.sizeStock || DEFAULT_SIZE_STOCK) });
    setProdDesc(p.shortDescription || '');
    const matSpec = p.specifications?.find((s) => /material|upper/i.test(s.label));
    const soleSpec = p.specifications?.find((s) => /sole|craft/i.test(s.label));
    setProdMaterialSpec(matSpec?.value || 'Genuine Cow Leather Upper');
    setProdSoleSpec(soleSpec?.value || 'Cushioned Insole & Durable Outsole');
    const extras = (p.specifications || []).filter(
      (s) => s !== matSpec && s !== soleSpec && !/listing status|collection line/i.test(s.label)
    );
    setProdSpecsExtra(extras);
    setProdPublished(p.isPublished !== false);
    setProdNewArrival(Boolean(p.isNewArrival));
    setProdBestSeller(Boolean(p.isBestSeller));
    setProdFeatured(Boolean(p.isFeatured));
    setProdIsSample(Boolean(p.isSampleListing));
    setProductError('');
    setTimeout(() => {
      productFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handlePhotoFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProductError('');
    setUploadingImages(true);
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
          setProductError(`"${file.name}" skipped — use PNG, JPG, or WebP images.`);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setProductError(`"${file.name}" exceeds the 5 MB image limit.`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Could not read file'));
          reader.readAsDataURL(file);
        });
        const res = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify({ dataUrl }),
        });
        const data = await res.json();
        if (!res.ok) {
          setProductError(data.error || `Failed to upload ${file.name}`);
          continue;
        }
        if (data.url) uploaded.push(data.url);
      }
      if (uploaded.length > 0) {
        setProdImages((prev) => [...prev, ...uploaded]);
        setStatusMsg(`${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} uploaded.`);
      }
    } catch {
      setProductError('Image upload failed. Check your connection and try again.');
    } finally {
      setUploadingImages(false);
    }
  };

  const totalRevenue = useMemo(
    () => adminOrders.reduce((s, o) => s + (o.totalBdt || 0), 0),
    [adminOrders]
  );

  if (!authChecked) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center text-sm text-[#382318]">
        Checking admin console access...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 lg:py-16">
        <div className="bg-white border border-[#E9DFD1] p-7 sm:p-9 space-y-5">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <UnityLogo variant="crest" className="h-20" />
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#B58A4A] font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>{bootstrapped ? 'Admin Sign In' : 'Initialize Admin Account'}</span>
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#24150F]">
              Unity Leather Admin Console
            </h1>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <p className="text-sm leading-6 text-[#6B5A4D] text-center">
              Sign in with the Google account that has an active administrator record in Unity Leather.
            </p>
            <GoogleSignInButton
              onClick={handleAdminGoogleSignIn}
              disabled={adminAuthBusy}
              label={adminAuthBusy ? 'Verifying Google account...' : 'Continue with Google'}
            />
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="w-full text-center text-xs text-[#382318] hover:underline"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (authenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white border border-[#E9DFD1] p-7 sm:p-9 space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6B5A4D]">
            <Check className="w-4 h-4 text-green-700" />
            Administrator identity verified
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#24150F]">
            Unity Leather Admin Console
          </h1>
          <p className="text-sm text-[#6B5A4D]">
            Signed in as <strong>{adminUser?.email || 'verified Google account'}</strong>.
            Your Firebase account is verified and its administrator record is active.
          </p>
          <div className="border border-[#E9DFD1] bg-[#F7F3EC] p-4 space-y-2">
            <p className="text-sm font-semibold text-[#24150F]">Store management is not connected yet</p>
            <p className="text-sm leading-6 text-[#6B5A4D]">
              This published AI Studio site is a static storefront. Product editing, inventory,
              orders, coupons and store settings still depend on the Express admin API, which is
              not part of this deployment. Those controls are intentionally unavailable here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="w-full py-3 border border-[#24150F] text-xs font-semibold uppercase tracking-wider"
          >
            Return to Storefront
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOutFirebase();
              setAdminUser(null);
              setAuthenticated(false);
            }}
            className="w-full py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
          >
            <LogOut className="w-3.5 h-3.5 inline mr-2" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-5 border-b border-[#E9DFD1] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#B58A4A] font-semibold">
            Store Operations
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#24150F]">
            Unity Leather Admin Console
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {statusMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#24150F] bg-[#E9DFD1] px-3 py-1.5">
              <Check className="w-3.5 h-3.5 text-[#B58A4A]" />
              {statusMsg}
            </span>
          )}
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="px-4 py-2 border border-[#24150F] text-xs font-semibold uppercase tracking-wider"
          >
            View Storefront
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOutFirebase();
              setAdminUser(null);
              setAuthenticated(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#E9DFD1] p-2 space-y-1">
          {ADMIN_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#24150F] text-[#F7F3EC]'
                    : 'text-[#24150F] hover:bg-[#F7F3EC]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#B58A4A] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Orders', value: String(adminOrders.length) },
                  { label: 'Gross Revenue', value: formatBdt(totalRevenue) },
                  {
                    label: 'Website Products',
                    value: `${liveProductsCount} / ${allAdminProducts.length}`,
                  },
                  { label: 'Registered Customers', value: String(adminCustomers.length) },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-[#E9DFD1] p-5">
                    <div className="text-[11px] uppercase tracking-wider text-[#382318]/70">
                      {kpi.label}
                    </div>
                    <div className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#24150F] tabular-nums">
                      {kpi.value}
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-[#E9DFD1] p-6">
                <h2 className="font-display text-xl font-semibold text-[#24150F] mb-3">
                  Recent Orders
                </h2>
                <div className="divide-y divide-[#E9DFD1] text-xs">
                  {adminOrders.slice(0, 6).map((ord) => (
                    <div key={ord.id} className="py-3 flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-[#24150F]">{ord.id}</span> ·{' '}
                        {ord.customerName} ({ord.district})
                      </div>
                      <div className="tabular-nums font-semibold">
                        {formatBdt(ord.totalBdt)} · {ord.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'homepage' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Homepage Sections Visibility
              </h2>
              <div className="divide-y divide-[#E9DFD1]">
                {homepageSections.map((sec) => (
                  <div key={sec.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#24150F]">{sec.title}</div>
                      <div className="text-xs text-[#382318]/75">{sec.subtitle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = homepageSections.map((s) =>
                          s.id === sec.id ? { ...s, enabled: !s.enabled } : s
                        );
                        await fetch('/api/admin/homepage-sections', {
                          method: 'PUT',
                          headers: adminHeaders(),
                          body: JSON.stringify({ sections: updated }),
                        });
                        await onRefreshStorefront();
                        setStatusMsg('Homepage sections updated.');
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold border ${
                        sec.enabled
                          ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                          : 'bg-[#F7F3EC] text-[#382318] border-[#E9DFD1]'
                      }`}
                    >
                      {sec.enabled ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                  Active Storefront Categories
                </h2>
                <div className="divide-y divide-[#E9DFD1]">
                  {categories.map((cat) => (
                    <div key={cat.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-[#24150F]">{cat.name}</div>
                        <div className="text-xs text-[#382318]/75">{cat.subtitle}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/categories/${cat.id}`, {
                              method: 'PUT',
                              headers: adminHeaders(),
                              body: JSON.stringify({ featured: !cat.featured }),
                            });
                            await onRefreshStorefront();
                            setStatusMsg('Category updated.');
                          }}
                          className="px-3 py-1.5 text-xs border border-[#E9DFD1] bg-[#F7F3EC]"
                        >
                          {cat.featured ? 'Featured' : 'Standard'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E9DFD1] p-6 space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#24150F]">
                  Future Expansion Proposals
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {FUTURE_CATEGORIES_ROADMAP.map((fc) => (
                    <div key={fc.id} className="p-4 border border-dashed border-[#B58A4A]/60 bg-[#F7F3EC]/60">
                      <div className="text-[11px] uppercase tracking-wider text-[#382318]/70">
                        {fc.evaluationStage}
                      </div>
                      <div className="font-display text-lg font-semibold text-[#24150F] mt-1">
                        {fc.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="space-y-6">
              {/* Product Studio Form (Create / Edit) */}
              <form
                ref={productFormRef}
                onSubmit={async (e) => {
                  e.preventDefault();
                  setProductError('');
                  const numericPrice = Number(prodPrice);
                  if (!prodName.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
                    setProductError('Enter a valid product name and selling price in BDT.');
                    return;
                  }
                  const numericCompare = prodOriginalPrice.trim()
                    ? Number(prodOriginalPrice.trim())
                    : 0;
                  if (numericCompare > 0 && numericCompare <= numericPrice) {
                    setProductError('Compare-at price must be higher than the selling price (or leave blank).');
                    return;
                  }
                  const activeSizes = [...prodSizes].sort((a, b) => a - b);
                  if (activeSizes.length === 0) {
                    setProductError('Select at least one EU shoe size.');
                    return;
                  }

                  setSavingProduct(true);
                  try {
                    const cat = categories.find((c) => c.id === prodCategoryId);
                    const normalizedSizeStock: Record<number, number> = {};
                    for (const sz of activeSizes) {
                      normalizedSizeStock[sz] = Math.max(0, Number(prodSizeStock[sz] ?? 3));
                    }
                    const specs = [
                      { label: 'Collection Line', value: prodSourcingModel },
                      ...(prodMaterialSpec.trim()
                        ? [{ label: 'Upper & Material', value: prodMaterialSpec.trim() }]
                        : []),
                      ...(prodSoleSpec.trim()
                        ? [{ label: 'Sole & Comfort', value: prodSoleSpec.trim() }]
                        : []),
                      ...prodSpecsExtra.filter((s) => s.label.trim() && s.value.trim()),
                    ];

                    const payload = {
                      sku: prodSku.trim() || `UL-BD-${Math.floor(100 + Math.random() * 899)}`,
                      name: prodName.trim(),
                      categoryId: prodCategoryId,
                      categoryLabel: cat?.name || 'Formal Shoes',
                      sourcingModel: prodSourcingModel,
                      priceBdt: numericPrice,
                      originalPriceBdt: numericCompare > numericPrice ? numericCompare : null,
                      isNewArrival: prodNewArrival,
                      isBestSeller: prodBestSeller,
                      isFeatured: prodFeatured,
                      isPublished: prodPublished,
                      isSampleListing: prodIsSample,
                      stockStatus: prodStockStatus,
                      images: prodImages.length > 0 ? prodImages : cat?.image ? [cat.image] : [],
                      colors: prodColors.length > 0 ? prodColors : [PRESET_COLORS[0]],
                      sizes: activeSizes,
                      sizeStock: normalizedSizeStock,
                      shortDescription:
                        prodDesc.trim() ||
                        `${prodName.trim()} crafted in genuine leather by Unity Leather.`,
                      specifications: specs,
                    };

                    const url = editingProductId
                      ? `/api/admin/products/${editingProductId}`
                      : '/api/admin/products';
                    const method = editingProductId ? 'PUT' : 'POST';
                    const res = await fetch(url, {
                      method,
                      headers: adminHeaders(),
                      body: JSON.stringify(payload),
                    });
                    const data = await res.json();
                    if (!res.ok) {
                      setProductError(data.error || 'Could not save product.');
                      return;
                    }
                    if (Array.isArray(data.products)) {
                      setAdminProducts(data.products);
                    }
                    await onRefreshStorefront();
                    setStatusMsg(
                      editingProductId
                        ? `Updated "${payload.name}" (${payload.isPublished ? 'Live on website' : 'Hidden'}).`
                        : `Added "${payload.name}" (${payload.isPublished ? 'Live on website' : 'Saved hidden'}).`
                    );
                    resetProductForm();
                  } catch {
                    setProductError('Network error while saving product.');
                  } finally {
                    setSavingProduct(false);
                  }
                }}
                className="bg-white border border-[#E9DFD1] p-6 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E9DFD1]">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                      Manual Product Studio · ৳1,500–2,000+ Margin Ready
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#24150F] flex items-center gap-2 mt-0.5">
                      {editingProductId ? (
                        <>
                          <Edit3 className="w-5 h-5 text-[#B58A4A]" />
                          <span>Edit Product: {prodName || prodSku}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-5 h-5 text-[#B58A4A]" />
                          <span>Add Manual Product & Photos</span>
                        </>
                      )}
                    </h2>
                  </div>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E9DFD1] bg-[#F7F3EC] text-xs font-semibold text-[#24150F] hover:border-[#24150F]"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel Edit & Start New</span>
                    </button>
                  )}
                </div>

                {productError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                    {productError}
                  </div>
                )}

                {/* 1. Product Photos Uploader */}
                <div className="space-y-3 bg-[#F7F3EC]/70 border border-[#E9DFD1] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F]">
                        1. Product Photos (Unity Leather Pictures)
                      </label>
                      <p className="text-[11px] text-[#382318]/75">
                        Upload your gathered PNG/JPG/WebP photos directly. First photo becomes the main card image.
                      </p>
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318]">
                      <Upload className="w-3.5 h-3.5 text-[#B58A4A]" />
                      <span>{uploadingImages ? 'Uploading...' : 'Upload Photos'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        multiple
                        disabled={uploadingImages}
                        onChange={(e) => {
                          handlePhotoFilesUpload(e.target.files);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste an image URL (/uploads/... or https://...)"
                      className="flex-1 min-w-[220px] bg-white border border-[#E9DFD1] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = imageUrlInput.trim();
                        if (!url) return;
                        setProdImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
                        setImageUrlInput('');
                      }}
                      className="px-4 py-2 border border-[#24150F] bg-white text-xs font-semibold text-[#24150F] hover:bg-[#E9DFD1]"
                    >
                      Attach URL
                    </button>
                  </div>

                  {prodImages.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-1">
                      {prodImages.map((img, idx) => (
                        <div
                          key={`${img}-${idx}`}
                          className={`bg-white border p-2 space-y-1.5 ${
                            idx === 0 ? 'border-[#B58A4A] ring-1 ring-[#B58A4A]/40' : 'border-[#E9DFD1]'
                          }`}
                        >
                          <div className="aspect-square bg-[#F7F3EC] overflow-hidden relative">
                            <img src={img} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                            {idx === 0 && (
                              <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-[#24150F] text-[#B58A4A] text-[10px] font-semibold uppercase inline-flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                Main
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            {idx !== 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setProdImages((prev) => [
                                    img,
                                    ...prev.filter((_, i) => i !== idx),
                                  ])
                                }
                                className="text-[#24150F] font-semibold hover:text-[#B58A4A]"
                              >
                                Make Main
                              </button>
                            ) : (
                              <span className="text-[#382318]/60">Primary</span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setProdImages((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-red-700 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#382318]/75 py-2 border border-dashed border-[#B58A4A]/50 text-center bg-white/60">
                      No custom photos attached yet. Upload your Unity Leather photo(s) above, or the category cover image will be used.
                    </div>
                  )}
                </div>

                {/* 2. Core Details & BDT Pricing */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#24150F]">
                    2. Product Details & Pricing (BDT)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">SKU Code</label>
                      <input
                        type="text"
                        required
                        value={prodSku}
                        onChange={(e) => setProdSku(e.target.value)}
                        placeholder="UL-BD-101"
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-[#382318] mb-1">Product Name</label>
                      <input
                        type="text"
                        required
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        placeholder="e.g. Unity Classic Penny Loafer — Brown"
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">Category</label>
                      <select
                        value={prodCategoryId}
                        onChange={(e) => setProdCategoryId(e.target.value as ExistingCategoryId)}
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">
                        Selling Price (৳ BDT)
                      </label>
                      <input
                        type="number"
                        required
                        min={100}
                        step={10}
                        value={prodPrice}
                        onChange={(e) => setProdPrice(Number(e.target.value))}
                        placeholder="1750"
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 tabular-nums font-semibold"
                      />
                      <div className="mt-1 flex flex-wrap gap-1">
                        {[1500, 1650, 1750, 1850, 2000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setProdPrice(preset)}
                            className={`px-1.5 py-0.5 text-[10px] border tabular-nums ${
                              prodPrice === preset
                                ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                                : 'bg-white text-[#382318] border-[#E9DFD1]'
                            }`}
                          >
                            ৳{preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">
                        Compare-At Price (Optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={10}
                        value={prodOriginalPrice}
                        onChange={(e) => setProdOriginalPrice(e.target.value)}
                        placeholder="e.g. 2000 (crossed out)"
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">Stock Status</label>
                      <select
                        value={prodStockStatus}
                        onChange={(e) => setProdStockStatus(e.target.value as StockStatus)}
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      >
                        {STOCK_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">Sourcing Line</label>
                      <select
                        value={prodSourcingModel}
                        onChange={(e) => setProdSourcingModel(e.target.value as SourcingModel)}
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      >
                        <option value="Unity Leather Own-Brand">Unity Leather Own-Brand</option>
                        <option value="Curated Supplier Line">Curated Supplier Line</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#382318] mb-1">
                      Product Description
                    </label>
                    <textarea
                      rows={2}
                      value={prodDesc}
                      onChange={(e) => setProdDesc(e.target.value)}
                      placeholder="Describe leather finish, comfort fit, occasion (office, Eid, daily wear), and Barishal showroom sizing notes..."
                      className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                {/* 3. Colors, EU Sizes & Stock Matrix */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#E9DFD1]">
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F]">
                      3. Leather Colors
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.map((col) => {
                        const selected = prodColors.some((c) => c.name === col.name);
                        return (
                          <button
                            key={col.name}
                            type="button"
                            onClick={() =>
                              setProdColors((prev) =>
                                selected
                                  ? prev.length > 1
                                    ? prev.filter((c) => c.name !== col.name)
                                    : prev
                                  : [...prev, col]
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] border ${
                              selected
                                ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                                : 'bg-[#F7F3EC] text-[#24150F] border-[#E9DFD1]'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-white/40"
                              style={{ backgroundColor: col.hex }}
                            />
                            <span>{col.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="color"
                        value={customColorHex}
                        onChange={(e) => setCustomColorHex(e.target.value)}
                        className="w-8 h-8 border border-[#E9DFD1] bg-white p-0.5 cursor-pointer"
                        aria-label="Custom color swatch"
                      />
                      <input
                        type="text"
                        value={customColorName}
                        onChange={(e) => setCustomColorName(e.target.value)}
                        placeholder="Custom shade (e.g. Oxblood)"
                        className="flex-1 bg-[#F7F3EC] border border-[#E9DFD1] px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = customColorName.trim();
                          if (!name) return;
                          setProdColors((prev) =>
                            prev.some((c) => c.name.toLowerCase() === name.toLowerCase())
                              ? prev
                              : [...prev, { name, hex: customColorHex }]
                          );
                          setCustomColorName('');
                        }}
                        className="px-3 py-1.5 border border-[#E9DFD1] bg-white text-xs font-semibold hover:border-[#24150F]"
                      >
                        Add Shade
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F]">
                      4. Available EU Sizes & Pair Stock
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                      {EU_SIZES.map((sz) => {
                        const active = prodSizes.includes(sz);
                        const qty = prodSizeStock[sz] ?? 3;
                        return (
                          <div
                            key={sz}
                            className={`border p-1.5 text-center space-y-1 ${
                              active ? 'border-[#24150F] bg-[#F7F3EC]' : 'border-[#E9DFD1] bg-white opacity-60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setProdSizes((prev) =>
                                  active
                                    ? prev.length > 1
                                      ? prev.filter((s) => s !== sz)
                                      : prev
                                    : [...prev, sz].sort((a, b) => a - b)
                                )
                              }
                              className={`w-full py-0.5 text-[11px] font-bold ${
                                active ? 'bg-[#24150F] text-[#F7F3EC]' : 'bg-[#E9DFD1] text-[#382318]'
                              }`}
                            >
                              EU {sz}
                            </button>
                            <input
                              type="number"
                              min={0}
                              disabled={!active}
                              value={active ? qty : 0}
                              onChange={(e) =>
                                setProdSizeStock((prev) => ({
                                  ...prev,
                                  [sz]: Math.max(0, Number(e.target.value)),
                                }))
                              }
                              aria-label={`Stock for EU ${sz}`}
                              className="w-full text-center bg-white border border-[#E9DFD1] py-0.5 text-[11px] tabular-nums"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4. Specifications & Website Visibility Authority */}
                <div className="space-y-3 pt-2 border-t border-[#E9DFD1]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">
                        Upper & Material Spec
                      </label>
                      <input
                        type="text"
                        value={prodMaterialSpec}
                        onChange={(e) => setProdMaterialSpec(e.target.value)}
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#382318] mb-1">
                        Sole & Comfort Spec
                      </label>
                      <input
                        type="text"
                        value={prodSoleSpec}
                        onChange={(e) => setProdSoleSpec(e.target.value)}
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      />
                    </div>
                  </div>

                  {prodSpecsExtra.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                      <input
                        type="text"
                        value={spec.label}
                        onChange={(e) =>
                          setProdSpecsExtra((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s))
                          )
                        }
                        placeholder="Spec label (e.g. Origin)"
                        className="sm:col-span-2 bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-1.5"
                      />
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) =>
                          setProdSpecsExtra((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                          )
                        }
                        placeholder="Spec value"
                        className="sm:col-span-2 bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setProdSpecsExtra((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="px-3 py-1.5 border border-[#E9DFD1] text-red-700 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setProdSpecsExtra((prev) => [...prev, { label: '', value: '' }])
                    }
                    className="text-xs font-semibold text-[#B58A4A] hover:underline"
                  >
                    + Add Custom Specification Row
                  </button>
                </div>

                {/* Website Authority & Homepage Placement */}
                <div className="bg-[#F7F3EC] border border-[#E9DFD1] p-4 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#24150F]">
                    5. Website Visibility Authority & Storefront Placement
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="inline-flex items-center gap-2 font-semibold text-[#24150F] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prodPublished}
                        onChange={(e) => setProdPublished(e.target.checked)}
                        className="accent-[#24150F]"
                      />
                      <span>Live on Website (Visible to Customers)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-[#382318] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prodNewArrival}
                        onChange={(e) => setProdNewArrival(e.target.checked)}
                        className="accent-[#24150F]"
                      />
                      <span>Latest Collections</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-[#382318] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prodBestSeller}
                        onChange={(e) => setProdBestSeller(e.target.checked)}
                        className="accent-[#24150F]"
                      />
                      <span>Top Selling</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-[#382318] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prodFeatured}
                        onChange={(e) => setProdFeatured(e.target.checked)}
                        className="accent-[#24150F]"
                      />
                      <span>Featured</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-[#382318] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prodIsSample}
                        onChange={(e) => setProdIsSample(e.target.checked)}
                        className="accent-[#24150F]"
                      />
                      <span>Mark as Sample Listing</span>
                    </label>
                  </div>
                  <p className="text-[11px] text-[#382318]/75">
                    Unchecking <strong>Live on Website</strong> keeps this product saved inside Admin Console while removing it from the customer storefront, search, and shop pages.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingProduct || uploadingImages}
                    className="px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] disabled:opacity-50"
                  >
                    {savingProduct
                      ? 'Saving...'
                      : editingProductId
                      ? 'Update Product'
                      : prodPublished
                      ? 'Publish Product to Website'
                      : 'Save Product as Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="px-4 py-3 border border-[#E9DFD1] text-xs font-semibold text-[#382318] hover:border-[#24150F]"
                  >
                    Reset Form
                  </button>
                </div>
              </form>

              {/* Website Visibility Authority & Product Catalog List */}
              <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E9DFD1]">
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#24150F]">
                      Product Website Authority ({allAdminProducts.length})
                    </h3>
                    <p className="text-xs text-[#382318]/80">
                      <span className="font-semibold text-[#24150F]">{liveProductsCount} live on website</span> ·{' '}
                      <span>{hiddenProductsCount} hidden from customers</span> ·{' '}
                      <span>{sampleProductsCount} initial sample listings</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/admin/products/bulk-visibility', {
                          method: 'POST',
                          headers: adminHeaders(),
                          body: JSON.stringify({ action: 'hide-samples' }),
                        });
                        const data = await res.json();
                        if (res.ok && Array.isArray(data.products)) {
                          setAdminProducts(data.products);
                          await onRefreshStorefront();
                          setStatusMsg('All sample listings hidden from public website.');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#B58A4A] bg-[#F7F3EC] text-[11px] font-semibold text-[#24150F] hover:bg-[#E9DFD1]"
                    >
                      <EyeOff className="w-3.5 h-3.5 text-[#B58A4A]" />
                      <span>Hide Sample Listings</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/admin/products/bulk-visibility', {
                          method: 'POST',
                          headers: adminHeaders(),
                          body: JSON.stringify({ action: 'publish-all' }),
                        });
                        const data = await res.json();
                        if (res.ok && Array.isArray(data.products)) {
                          setAdminProducts(data.products);
                          await onRefreshStorefront();
                          setStatusMsg('All catalog products set live on website.');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#24150F] text-[#F7F3EC] text-[11px] font-semibold hover:bg-[#382318]"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#B58A4A]" />
                      <span>Show All on Website</span>
                    </button>
                  </div>
                </div>

                {/* Filter & Search Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {(
                      [
                        { id: 'all', label: `All (${allAdminProducts.length})` },
                        { id: 'live', label: `Live on Web (${liveProductsCount})` },
                        { id: 'hidden', label: `Hidden (${hiddenProductsCount})` },
                        { id: 'sample', label: `Samples (${sampleProductsCount})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setCatalogFilter(f.id)}
                        className={`px-3 py-1.5 font-semibold border ${
                          catalogFilter === f.id
                            ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                            : 'bg-[#F7F3EC] text-[#382318] border-[#E9DFD1]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#382318]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catalogQuery}
                      onChange={(e) => setCatalogQuery(e.target.value)}
                      placeholder="Filter by SKU, name, category..."
                      className="w-full bg-[#F7F3EC] border border-[#E9DFD1] pl-8 pr-3 py-1.5 text-xs"
                    />
                  </div>
                </div>

                {/* Catalog Rows */}
                <div className="divide-y divide-[#E9DFD1] text-xs">
                  {filteredCatalogProducts.length === 0 ? (
                    <div className="py-8 text-center text-[#382318]/75">
                      No products match this filter.
                    </div>
                  ) : (
                    filteredCatalogProducts.map((p) => {
                      const isLive = p.isPublished !== false;
                      const totalPairs = Object.values(p.sizeStock || {}).reduce(
                        (a, b) => a + b,
                        0
                      );
                      return (
                        <div
                          key={p.id}
                          className={`py-3.5 flex flex-wrap items-center justify-between gap-3 ${
                            !isLive ? 'opacity-70 bg-[#F7F3EC]/40 px-2' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-[240px]">
                            <img
                              src={p.images?.[0]}
                              alt={p.name}
                              className="w-12 h-12 object-cover border border-[#E9DFD1] bg-[#F7F3EC] shrink-0"
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[11px] text-[#382318]/75">
                                  {p.sku}
                                </span>
                                <span className="px-1.5 py-0.5 text-[10px] border border-[#E9DFD1] bg-[#F7F3EC] text-[#382318]">
                                  {p.categoryLabel}
                                </span>
                                {p.isSampleListing ? (
                                  <span className="px-1.5 py-0.5 text-[10px] bg-[#E9DFD1] text-[#382318]">
                                    Sample
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 text-[10px] bg-[#24150F] text-[#B58A4A] font-semibold">
                                    Manual / Custom
                                  </span>
                                )}
                              </div>
                              <div className="font-semibold text-[#24150F] mt-0.5">{p.name}</div>
                              <div className="text-[11px] text-[#382318]/70 tabular-nums">
                                {totalPairs} pairs · {p.images?.length || 0} photo
                                {(p.images?.length || 0) === 1 ? '' : 's'} · {p.stockStatus}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                            <div className="text-right mr-1">
                              <div className="font-bold text-[#24150F]">
                                {formatBdt(p.priceBdt)}
                              </div>
                              {p.originalPriceBdt && p.originalPriceBdt > p.priceBdt && (
                                <div className="text-[10px] line-through text-[#382318]/60">
                                  {formatBdt(p.originalPriceBdt)}
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/admin/products/${p.id}`, {
                                  method: 'PUT',
                                  headers: adminHeaders(),
                                  body: JSON.stringify({ isPublished: !isLive }),
                                });
                                const data = await res.json();
                                if (res.ok && Array.isArray(data.products)) {
                                  setAdminProducts(data.products);
                                  await onRefreshStorefront();
                                  setStatusMsg(
                                    `"${p.name}" is now ${
                                      !isLive ? 'visible on the website' : 'hidden from the website'
                                    }.`
                                  );
                                }
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold border transition-colors ${
                                isLive
                                  ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F] hover:bg-[#382318]'
                                  : 'bg-[#F7F3EC] text-[#382318] border-[#E9DFD1] hover:border-[#24150F]'
                              }`}
                            >
                              {isLive ? (
                                <>
                                  <Eye className="w-3.5 h-3.5 text-[#B58A4A]" />
                                  <span>On Website</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Hidden</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => startEditingProduct(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E9DFD1] bg-white text-[#24150F] hover:border-[#24150F]"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-[#B58A4A]" />
                              <span>Edit</span>
                            </button>

                            {confirmDeleteId === p.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch(`/api/admin/products/${p.id}`, {
                                      method: 'DELETE',
                                      headers: { Authorization: `Bearer ${adminToken}` },
                                    });
                                    const data = await res.json();
                                    if (res.ok && Array.isArray(data.products)) {
                                      setAdminProducts(data.products);
                                    }
                                    setConfirmDeleteId(null);
                                    if (editingProductId === p.id) resetProductForm();
                                    await onRefreshStorefront();
                                    setStatusMsg(`Deleted "${p.name}".`);
                                  }}
                                  className="px-2.5 py-1.5 bg-red-700 text-white font-semibold"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 border border-[#E9DFD1] bg-white"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="p-1.5 text-[#382318]/60 hover:text-red-700"
                                aria-label={`Delete ${p.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Showroom Size Stock Matrix
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-[#F7F3EC] border-b border-[#E9DFD1]">
                    <tr>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Product</th>
                      <th className="p-3">Website Visibility</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Total Pairs</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9DFD1]">
                    {allAdminProducts.map((p) => {
                      const totalPairs = Object.values(p.sizeStock || {}).reduce((a, b) => a + b, 0);
                      const isLive = p.isPublished !== false;
                      return (
                        <tr key={p.id}>
                          <td className="p-3 font-mono">{p.sku}</td>
                          <td className="p-3 font-semibold text-[#24150F]">{p.name}</td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 text-[10px] font-semibold border ${
                                isLive
                                  ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                                  : 'bg-[#F7F3EC] text-[#382318] border-[#E9DFD1]'
                              }`}
                            >
                              {isLive ? 'On Website' : 'Hidden'}
                            </span>
                          </td>
                          <td className="p-3">{p.stockStatus}</td>
                          <td className="p-3 font-bold">{totalPairs}</td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('products');
                                startEditingProduct(p);
                              }}
                              className="text-[#B58A4A] font-semibold hover:underline"
                            >
                              Edit Stock
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Order Fulfillment Queue
              </h2>
              <div className="divide-y divide-[#E9DFD1]">
                {adminOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-[#24150F]">{ord.id}</div>
                      <div className="text-[#382318]/80">
                        {ord.customerName} · {ord.phone} · {ord.district}
                        {ord.email ? ` · ${ord.email}` : ''}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold tabular-nums">{formatBdt(ord.totalBdt)}</span>
                      <button
                        type="button"
                        onClick={() => prefillEmailFromOrder(ord)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#E9DFD1] bg-[#F7F3EC] text-[#24150F] font-semibold hover:border-[#24150F]"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#B58A4A]" />
                        <span>Email via Gmail</span>
                      </button>
                      <select
                        value={ord.status}
                        onChange={async (e) => {
                          await fetch(`/api/admin/orders/${ord.id}/status`, {
                            method: 'PUT',
                            headers: adminHeaders(),
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          await loadAdminData();
                          setStatusMsg(`Order ${ord.id} status updated.`);
                        }}
                        className="bg-[#F7F3EC] border border-[#E9DFD1] px-2.5 py-1.5 text-xs"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'gmail' && (
            <div className="space-y-6">
              {needsGmailAuth || !gmailToken ? (
                <div className="bg-white border border-[#E9DFD1] p-7 sm:p-9 space-y-5 max-w-xl">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#B58A4A] font-semibold">
                      <Mail className="w-3.5 h-3.5" />
                      <span>Google Workspace Integration</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#24150F]">
                      Connect Gmail to Unity Leather
                    </h2>
                    <p className="text-xs text-[#382318]/80 leading-relaxed">
                      Sign in with Google to view customer messages, search your inbox, save drafts,
                      and send order status emails directly from the Admin Console. Sending or
                      trashing emails always asks for your confirmation first.
                    </p>
                  </div>

                  {gmailError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                      {gmailError}
                    </div>
                  )}

                  <div className="pt-1">
                    <GoogleSignInButton
                      onClick={handleConnectGmail}
                      disabled={gmailConnecting}
                      label={gmailConnecting ? 'Connecting Gmail...' : 'Sign in with Google'}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {/* Gmail Header Bar */}
                  <div className="bg-white border border-[#E9DFD1] p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                        Connected Gmail Account
                      </div>
                      <div className="font-display text-xl font-semibold text-[#24150F]">
                        {gmailProfile?.emailAddress || 'Gmail Connected'}
                      </div>
                      {gmailProfile && (
                        <div className="text-xs text-[#382318]/75 tabular-nums">
                          {gmailProfile.messagesTotal.toLocaleString()} total messages ·{' '}
                          {gmailProfile.threadsTotal.toLocaleString()} threads
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={gmailLoading}
                        onClick={() => void refreshGmailInbox()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E9DFD1] bg-[#F7F3EC] text-xs font-semibold text-[#24150F] hover:border-[#24150F]"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-[#B58A4A] ${
                            gmailLoading ? 'animate-spin' : ''
                          }`}
                        />
                        <span>{gmailLoading ? 'Refreshing...' : 'Refresh Inbox'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          disconnectGmailToken();
                          setGmailToken(null);
                          setNeedsGmailAuth(true);
                          setGmailProfile(null);
                          setGmailMessages([]);
                          setSelectedGmailMsg(null);
                          setStatusMsg('Gmail disconnected for this session.');
                        }}
                        className="px-3.5 py-2 border border-[#E9DFD1] text-xs font-semibold text-[#382318] hover:border-[#24150F]"
                      >
                        Disconnect Gmail
                      </button>
                    </div>
                  </div>

                  {gmailError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                      {gmailError}
                    </div>
                  )}

                  {/* Inbox + Message Reader Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-6 bg-white border border-[#E9DFD1] p-5 space-y-4">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void refreshGmailInbox(undefined, gmailSearch);
                        }}
                        className="flex gap-2"
                      >
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-[#382318]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={gmailSearch}
                            onChange={(e) => setGmailSearch(e.target.value)}
                            placeholder="Search Gmail (e.g. from:customer, order, is:unread)"
                            className="w-full bg-[#F7F3EC] border border-[#E9DFD1] pl-8 pr-3 py-2 text-xs"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={gmailLoading}
                          className="px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
                        >
                          Search
                        </button>
                      </form>

                      <div className="divide-y divide-[#E9DFD1] max-h-[460px] overflow-y-auto">
                        {gmailMessages.length === 0 ? (
                          <div className="py-8 text-center text-xs text-[#382318]/75">
                            {gmailLoading
                              ? 'Loading Gmail inbox...'
                              : 'No messages matched your query.'}
                          </div>
                        ) : (
                          gmailMessages.map((msg) => {
                            const active = selectedGmailMsg?.id === msg.id;
                            return (
                              <div
                                key={msg.id}
                                className={`py-3 px-2 space-y-1 transition-colors ${
                                  active ? 'bg-[#F7F3EC]' : 'hover:bg-[#F7F3EC]/50'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!gmailToken) return;
                                      setGmailBusy(true);
                                      setGmailError('');
                                      try {
                                        const detail = await getGmailMessageDetail(
                                          gmailToken,
                                          msg.id
                                        );
                                        setSelectedGmailMsg(detail);
                                        if (msg.unread) {
                                          await markGmailMessageRead(gmailToken, msg.id);
                                          setGmailMessages((prev) =>
                                            prev.map((m) =>
                                              m.id === msg.id ? { ...m, unread: false } : m
                                            )
                                          );
                                        }
                                      } catch (err: any) {
                                        setGmailError(
                                          err?.message || 'Unable to open email message.'
                                        );
                                      } finally {
                                        setGmailBusy(false);
                                      }
                                    }}
                                    className="text-left flex-1 min-w-0"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      {msg.unread && (
                                        <span
                                          className="w-2 h-2 rounded-full bg-[#B58A4A] shrink-0"
                                          title="Unread"
                                        />
                                      )}
                                      <span
                                        className={`text-xs truncate ${
                                          msg.unread
                                            ? 'font-bold text-[#24150F]'
                                            : 'font-semibold text-[#24150F]'
                                        }`}
                                      >
                                        {msg.subject}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-[#382318]/80 truncate mt-0.5">
                                      {msg.from}
                                    </div>
                                    <div className="text-[11px] text-[#382318]/65 line-clamp-2 mt-0.5">
                                      {msg.snippet}
                                    </div>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setGmailConfirmAction({ type: 'trash', message: msg })
                                    }
                                    className="p-1 text-[#382318]/50 hover:text-red-700 shrink-0"
                                    aria-label={`Move "${msg.subject}" to Trash`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Selected Message Reader */}
                    <div className="lg:col-span-6 bg-white border border-[#E9DFD1] p-5 space-y-4 min-h-[320px]">
                      {selectedGmailMsg ? (
                        <>
                          <div className="pb-3 border-b border-[#E9DFD1] space-y-1">
                            <h3 className="font-display text-xl font-semibold text-[#24150F]">
                              {selectedGmailMsg.subject}
                            </h3>
                            <div className="text-xs text-[#382318]/80">
                              <span className="font-semibold">From:</span> {selectedGmailMsg.from}
                            </div>
                            {selectedGmailMsg.date && (
                              <div className="text-[11px] text-[#382318]/65">
                                {selectedGmailMsg.date}
                              </div>
                            )}
                          </div>
                          <div className="text-xs text-[#24150F] whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto bg-[#F7F3EC]/50 p-3 border border-[#E9DFD1]">
                            {selectedGmailMsg.bodyText}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const emailMatch = /<([^>]+)>/.exec(selectedGmailMsg.from);
                                setComposeTo(
                                  emailMatch ? emailMatch[1] : selectedGmailMsg.from
                                );
                                setComposeSubject(
                                  selectedGmailMsg.subject.startsWith('Re:')
                                    ? selectedGmailMsg.subject
                                    : `Re: ${selectedGmailMsg.subject}`
                                );
                                setComposeBody(
                                  `\n\n--- Original Message ---\n${selectedGmailMsg.bodyText.slice(
                                    0,
                                    600
                                  )}`
                                );
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold"
                            >
                              <Reply className="w-3.5 h-3.5 text-[#B58A4A]" />
                              <span>Reply</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setGmailConfirmAction({
                                  type: 'trash',
                                  message: selectedGmailMsg,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Move to Trash</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-xs text-[#382318]/70 space-y-2">
                          <Mail className="w-8 h-8 text-[#B58A4A]/60" />
                          <p>Select any email on the left to read its content or reply.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compose & Order Email Desk */}
                  <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E9DFD1]">
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-[#24150F]">
                          Compose Email or Order Update
                        </h3>
                        <p className="text-xs text-[#382318]/75">
                          Pre-fill from an order or send a custom message via Gmail.
                        </p>
                      </div>
                      {adminOrders.length > 0 && (
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const ord = adminOrders.find((o) => o.id === e.target.value);
                            if (ord) prefillEmailFromOrder(ord);
                          }}
                          className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                        >
                          <option value="" disabled>
                            Pre-fill from Order...
                          </option>
                          {adminOrders.map((ord) => (
                            <option key={ord.id} value={ord.id}>
                              {ord.id} — {ord.customerName} ({formatBdt(ord.totalBdt)})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold text-[#382318] mb-1">
                          Recipient Email *
                        </label>
                        <input
                          type="email"
                          value={composeTo}
                          onChange={(e) => setComposeTo(e.target.value)}
                          placeholder="customer@example.com"
                          className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#382318] mb-1">Subject *</label>
                        <input
                          type="text"
                          value={composeSubject}
                          onChange={(e) => setComposeSubject(e.target.value)}
                          placeholder="Unity Leather Order Confirmation"
                          className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                        />
                      </div>
                    </div>

                    <div className="text-xs">
                      <label className="block font-semibold text-[#382318] mb-1">Message *</label>
                      <textarea
                        rows={6}
                        value={composeBody}
                        onChange={(e) => setComposeBody(e.target.value)}
                        placeholder="Write your message to the customer..."
                        className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={gmailBusy}
                        onClick={() => {
                          setGmailError('');
                          if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
                            setGmailError('Enter recipient email, subject, and message body.');
                            return;
                          }
                          setGmailConfirmAction({
                            type: 'send',
                            to: composeTo.trim(),
                            subject: composeSubject.trim(),
                            body: composeBody,
                          });
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5 text-[#B58A4A]" />
                        <span>Send via Gmail</span>
                      </button>
                      <button
                        type="button"
                        disabled={gmailBusy}
                        onClick={async () => {
                          if (!gmailToken) return;
                          setGmailError('');
                          if (!composeTo.trim() || !composeSubject.trim()) {
                            setGmailError('Enter recipient email and subject to save a draft.');
                            return;
                          }
                          setGmailBusy(true);
                          try {
                            await createGmailDraft(gmailToken, {
                              to: composeTo.trim(),
                              subject: composeSubject.trim(),
                              body: composeBody,
                            });
                            setStatusMsg('Saved email draft to Gmail.');
                          } catch (err: any) {
                            setGmailError(err?.message || 'Could not save draft.');
                          } finally {
                            setGmailBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E9DFD1] bg-[#F7F3EC] text-xs font-semibold text-[#24150F] hover:border-[#24150F]"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#B58A4A]" />
                        <span>Save Draft</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'sheets' && (
            <div className="space-y-6">
              {needsGmailAuth || !gmailToken ? (
                <div className="bg-white border border-[#E9DFD1] p-7 sm:p-9 space-y-5 max-w-xl">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#B58A4A] font-semibold">
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Google Workspace Integration</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#24150F]">
                      Connect Google Sheets to Unity Leather
                    </h2>
                    <p className="text-xs text-[#382318]/80 leading-relaxed">
                      Sign in with Google to browse your spreadsheets, preview sheet tabs, export
                      your Unity Leather catalog or orders, or import products from a sheet.
                      Any write or import always asks for your explicit confirmation first.
                    </p>
                  </div>

                  {sheetsError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                      {sheetsError}
                    </div>
                  )}

                  <div className="pt-1">
                    <GoogleSignInButton
                      onClick={handleConnectGmail}
                      disabled={gmailConnecting}
                      label={gmailConnecting ? 'Connecting Google...' : 'Sign in with Google'}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {/* Top Bar & Create New Ledger */}
                  <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E9DFD1]">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                          Google Sheets Store Sync
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                          Spreadsheets & Catalog Sync
                        </h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={sheetsLoading}
                          onClick={() => void loadSpreadsheetsList()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E9DFD1] bg-[#F7F3EC] text-xs font-semibold text-[#24150F] hover:border-[#24150F]"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 text-[#B58A4A] ${
                              sheetsLoading ? 'animate-spin' : ''
                            }`}
                          />
                          <span>{sheetsLoading ? 'Loading...' : 'Refresh Sheets'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            disconnectGmailToken();
                            setGmailToken(null);
                            setNeedsGmailAuth(true);
                            setSpreadsheets([]);
                            setSpreadsheetMeta(null);
                            setSheetRows([]);
                            setStatusMsg('Google Workspace disconnected for this session.');
                          }}
                          className="px-3.5 py-2 border border-[#E9DFD1] text-xs font-semibold text-[#382318] hover:border-[#24150F]"
                        >
                          Disconnect Google
                        </button>
                      </div>
                    </div>

                    {sheetsError && (
                      <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                        {sheetsError}
                      </div>
                    )}

                    {/* Create New Unity Leather Spreadsheet */}
                    <div className="flex flex-wrap items-center gap-2 bg-[#F7F3EC]/70 border border-[#E9DFD1] p-3 text-xs">
                      <input
                        type="text"
                        value={newLedgerTitle}
                        onChange={(e) => setNewLedgerTitle(e.target.value)}
                        placeholder="New spreadsheet title..."
                        className="flex-1 min-w-[220px] bg-white border border-[#E9DFD1] px-3 py-2"
                      />
                      <button
                        type="button"
                        disabled={sheetsBusy || !newLedgerTitle.trim()}
                        onClick={async () => {
                          if (!gmailToken) return;
                          setSheetsBusy(true);
                          setSheetsError('');
                          try {
                            const created = await createUnityLedgerSpreadsheet(
                              gmailToken,
                              newLedgerTitle.trim()
                            );
                            setSpreadsheetMeta(created);
                            setSelectedSpreadsheetId(created.spreadsheetId);
                            setSelectedSheetTab(created.sheets[0]?.title || 'Products');
                            setSheetRows([]);
                            await loadSpreadsheetsList(gmailToken);
                            setStatusMsg(`Created Google Sheet "${created.title}".`);
                          } catch (err: any) {
                            setSheetsError(err?.message || 'Failed to create spreadsheet.');
                          } finally {
                            setSheetsBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#24150F] text-[#F7F3EC] font-semibold uppercase tracking-wider hover:bg-[#382318] disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#B58A4A]" />
                        <span>Create Unity Ledger Sheet</span>
                      </button>
                    </div>

                    {/* Spreadsheet Selector & Manual ID */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-[#382318] mb-1">
                          Select Your Google Spreadsheet
                        </label>
                        <select
                          value={selectedSpreadsheetId}
                          onChange={(e) => void selectSpreadsheetAndLoadTabs(e.target.value)}
                          className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                        >
                          <option value="">
                            {spreadsheets.length === 0
                              ? 'Click "Refresh Sheets" or create one above...'
                              : 'Choose a spreadsheet...'}
                          </option>
                          {spreadsheets.map((file) => (
                            <option key={file.id} value={file.id}>
                              {file.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#382318] mb-1">
                          Or Load by Spreadsheet ID
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={manualSpreadsheetId}
                            onChange={(e) => setManualSpreadsheetId(e.target.value)}
                            placeholder="Paste Google Sheet ID..."
                            className="flex-1 bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => void selectSpreadsheetAndLoadTabs(manualSpreadsheetId)}
                            className="px-4 py-2 border border-[#24150F] bg-white font-semibold hover:bg-[#E9DFD1]"
                          >
                            Load
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Active Spreadsheet Tabs, Sync Actions & Preview */}
                  {spreadsheetMeta && (
                    <div className="bg-white border border-[#E9DFD1] p-6 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E9DFD1]">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                            Active Spreadsheet
                          </div>
                          <h3 className="font-display text-2xl font-semibold text-[#24150F]">
                            {spreadsheetMeta.title}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#382318]">Tab:</span>
                          {spreadsheetMeta.sheets.map((tab) => (
                            <button
                              key={tab.sheetId}
                              type="button"
                              onClick={() => void loadSelectedTabPreview(tab.title)}
                              className={`px-3 py-1.5 font-semibold border ${
                                selectedSheetTab === tab.title
                                  ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                                  : 'bg-[#F7F3EC] text-[#382318] border-[#E9DFD1]'
                              }`}
                            >
                              {tab.title}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Sync Controls */}
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <button
                          type="button"
                          disabled={sheetsBusy || !selectedSheetTab}
                          onClick={() =>
                            setSheetsConfirmAction({
                              type: 'export-products',
                              spreadsheetId: spreadsheetMeta.spreadsheetId,
                              spreadsheetTitle: spreadsheetMeta.title,
                              sheetTitle: selectedSheetTab,
                              rowCount: allAdminProducts.length,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#24150F] text-[#F7F3EC] font-semibold hover:bg-[#382318] disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#B58A4A]" />
                          <span>Export Catalog ({allAdminProducts.length}) to "{selectedSheetTab}"</span>
                        </button>

                        <button
                          type="button"
                          disabled={sheetsBusy || !selectedSheetTab}
                          onClick={() =>
                            setSheetsConfirmAction({
                              type: 'export-orders',
                              spreadsheetId: spreadsheetMeta.spreadsheetId,
                              spreadsheetTitle: spreadsheetMeta.title,
                              sheetTitle: selectedSheetTab,
                              rowCount: adminOrders.length,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#24150F] bg-[#F7F3EC] text-[#24150F] font-semibold hover:bg-[#E9DFD1] disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5 text-[#B58A4A]" />
                          <span>Export Orders ({adminOrders.length}) to "{selectedSheetTab}"</span>
                        </button>

                        <button
                          type="button"
                          disabled={sheetsBusy || sheetRows.length < 2}
                          onClick={() => {
                            setSheetsError('');
                            const parsed = sheetRows
                              .slice(1)
                              .filter((r) => (r[1] || '').trim() && Number(r[4]) > 0)
                              .map((r) => {
                                const rawCat = (r[2] || '').trim() as ExistingCategoryId;
                                const validCat = categories.some((c) => c.id === rawCat)
                                  ? rawCat
                                  : 'formal-shoes';
                                const price = Number(r[4]);
                                const compare = Number(r[5]);
                                return {
                                  sku: (r[0] || `UL-SHT-${Math.floor(100 + Math.random() * 899)}`).trim(),
                                  name: (r[1] || '').trim(),
                                  categoryId: validCat,
                                  priceBdt: price,
                                  originalPriceBdt:
                                    Number.isFinite(compare) && compare > price ? compare : undefined,
                                  shortDescription: (r[9] || '').trim(),
                                  isPublished: (r[8] || 'YES').trim().toUpperCase() !== 'NO',
                                  image: (r[10] || '').trim() || undefined,
                                };
                              });
                            if (parsed.length === 0) {
                              setSheetsError(
                                'No valid product rows found. Expected columns: SKU | Name | Category | Sourcing | Price (BDT).'
                              );
                              return;
                            }
                            setSheetsConfirmAction({
                              type: 'import-products',
                              sheetTitle: selectedSheetTab,
                              items: parsed,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#B58A4A] bg-white text-[#24150F] font-semibold hover:bg-[#F7F3EC] disabled:opacity-50"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-[#B58A4A]" />
                          <span>Import Products from "{selectedSheetTab}"</span>
                        </button>
                      </div>

                      {/* Preview Table */}
                      <div className="overflow-x-auto border border-[#E9DFD1]">
                        {sheetRows.length === 0 ? (
                          <div className="p-6 text-center text-xs text-[#382318]/75">
                            Tab "{selectedSheetTab}" is currently empty. Export products or orders above to populate it.
                          </div>
                        ) : (
                          <table className="w-full text-left text-xs tabular-nums">
                            <thead className="bg-[#F7F3EC] border-b border-[#E9DFD1]">
                              <tr>
                                {sheetRows[0].map((col, idx) => (
                                  <th key={idx} className="p-2.5 font-semibold text-[#24150F] whitespace-nowrap">
                                    {col || `Col ${idx + 1}`}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E9DFD1]">
                              {sheetRows.slice(1, 31).map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-[#F7F3EC]/40">
                                  {sheetRows[0].map((_, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="p-2.5 text-[#382318] max-w-[220px] truncate"
                                    >
                                      {row[cIdx] || ''}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Customer Directory
              </h2>
              {adminCustomers.length === 0 ? (
                <p className="text-xs text-[#382318]/80">
                  No registered customer accounts yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E9DFD1] text-xs">
                  {adminCustomers.map((c) => (
                    <div key={c.id} className="py-3 flex justify-between">
                      <div>
                        <span className="font-semibold text-[#24150F]">{c.name}</span> · {c.email}
                      </div>
                      <div className="tabular-nums">
                        {c.phone} · {c.district}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'banners' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Promotional Offers
              </h2>
              <div className="divide-y divide-[#E9DFD1]">
                {offers.map((offer) => (
                  <div key={offer.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs uppercase text-[#B58A4A]">{offer.kicker}</div>
                      <div className="text-sm font-semibold text-[#24150F]">{offer.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/offers/${offer.id}`, {
                          method: 'PUT',
                          headers: adminHeaders(),
                          body: JSON.stringify({ active: !offer.active }),
                        });
                        await onRefreshStorefront();
                        setStatusMsg('Offer status updated.');
                      }}
                      className="px-3.5 py-1.5 text-xs border border-[#E9DFD1] bg-[#F7F3EC]"
                    >
                      {offer.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'discounts' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Coupons & Discount Codes
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await fetch('/api/admin/coupons', {
                    method: 'POST',
                    headers: adminHeaders(),
                    body: JSON.stringify({
                      code: couponCode.toUpperCase(),
                      description: `${couponPct}% discount above ${formatBdt(couponMin)}`,
                      discountPercent: Number(couponPct),
                      minOrderBdt: Number(couponMin),
                      active: true,
                    }),
                  });
                  setCouponCode('');
                  await onRefreshStorefront();
                  setStatusMsg('Coupon created.');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Code (e.g. EID15)"
                  className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs font-mono uppercase"
                />
                <input
                  type="number"
                  required
                  value={couponPct}
                  onChange={(e) => setCouponPct(Number(e.target.value))}
                  placeholder="%"
                  className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs tabular-nums"
                />
                <input
                  type="number"
                  required
                  value={couponMin}
                  onChange={(e) => setCouponMin(Number(e.target.value))}
                  placeholder="Min BDT"
                  className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs tabular-nums"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
                >
                  Add Coupon
                </button>
              </form>
              <div className="divide-y divide-[#E9DFD1] text-xs">
                {coupons.map((c) => (
                  <div key={c.code} className="py-3 flex justify-between items-center">
                    <div>
                      <span className="font-mono font-bold text-[#24150F]">{c.code}</span> —{' '}
                      {c.description}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/coupons/${c.code}`, {
                          method: 'PUT',
                          headers: adminHeaders(),
                          body: JSON.stringify({ active: !c.active }),
                        });
                        await onRefreshStorefront();
                      }}
                      className="px-3 py-1 border border-[#E9DFD1] bg-[#F7F3EC]"
                    >
                      {c.active ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Verified Customer Reviews Moderation
              </h2>
              {reviews.length === 0 ? (
                <p className="text-xs text-[#382318]/80">No customer reviews submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#E9DFD1] text-xs">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-[#24150F]">
                          {rev.customerName} ({rev.orderId}) — {rev.rating}★
                        </div>
                        <div className="text-[#382318]/85 mt-1">{rev.comment}</div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews/${rev.id}/publish`, {
                            method: 'PUT',
                            headers: adminHeaders(),
                            body: JSON.stringify({ published: !rev.published }),
                          });
                          await onRefreshStorefront();
                        }}
                        className="px-3 py-1.5 border border-[#E9DFD1] bg-[#F7F3EC]"
                      >
                        {rev.published ? 'Published' : 'Unpublished'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="bg-white border border-[#E9DFD1] p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Category & Payment Summary
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {categories.map((cat) => {
                  const totalCount = allAdminProducts.filter((p) => p.categoryId === cat.id).length;
                  const liveCount = allAdminProducts.filter(
                    (p) => p.categoryId === cat.id && p.isPublished !== false
                  ).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-3 border border-[#E9DFD1] bg-[#F7F3EC]/40 flex justify-between"
                    >
                      <span className="font-semibold text-[#24150F]">{cat.name}</span>
                      <span className="tabular-nums">
                        {liveCount} live / {totalCount} total
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch('/api/admin/settings', {
                  method: 'PUT',
                  headers: adminHeaders(),
                  body: JSON.stringify(draftSettings),
                });
                await onRefreshStorefront();
                setStatusMsg('Store settings saved.');
              }}
              className="bg-white border border-[#E9DFD1] p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Storefront, Delivery & Showroom Settings
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold uppercase mb-1">Store Name</label>
                  <input
                    type="text"
                    value={draftSettings.storeName}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, storeName: e.target.value }))
                    }
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1">Hotline</label>
                  <input
                    type="text"
                    value={draftSettings.storePhone}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, storePhone: e.target.value }))
                    }
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase mb-1">Showroom Address</label>
                  <input
                    type="text"
                    value={draftSettings.storeAddress}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, storeAddress: e.target.value }))
                    }
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase mb-1">Announcement Bar</label>
                  <input
                    type="text"
                    value={draftSettings.announcementText}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, announcementText: e.target.value }))
                    }
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1">
                    Barishal Delivery (BDT)
                  </label>
                  <input
                    type="number"
                    value={draftSettings.barishalDeliveryFee}
                    onChange={(e) =>
                      setDraftSettings((s) => ({
                        ...s,
                        barishalDeliveryFee: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1">
                    Nationwide Delivery (BDT)
                  </label>
                  <input
                    type="number"
                    value={draftSettings.nationwideDeliveryFee}
                    onChange={(e) =>
                      setDraftSettings((s) => ({
                        ...s,
                        nationwideDeliveryFee: Number(e.target.value),
                      }))
                    }
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
              >
                Save Store Settings
              </button>
            </form>
          )}
        </main>
      </div>
      {/* Explicit Confirmation Modal for Gmail Send & Trash Mutations */}
      {gmailConfirmAction && (
        <div
          className="fixed inset-0 z-50 bg-[#24150F]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E9DFD1] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-xl font-semibold text-[#24150F]">
              {gmailConfirmAction.type === 'send'
                ? 'Confirm Sending Email via Gmail'
                : 'Move Email to Gmail Trash?'}
            </h3>
            {gmailConfirmAction.type === 'send' ? (
              <div className="space-y-2 text-xs text-[#382318]">
                <p>
                  You are about to send this email from your connected Gmail account (
                  <strong>{gmailProfile?.emailAddress || 'Gmail'}</strong>):
                </p>
                <div className="bg-[#F7F3EC] border border-[#E9DFD1] p-3 space-y-1">
                  <div>
                    <strong>To:</strong> {gmailConfirmAction.to}
                  </div>
                  <div>
                    <strong>Subject:</strong> {gmailConfirmAction.subject}
                  </div>
                  <div className="pt-1 border-t border-[#E9DFD1] text-[11px] whitespace-pre-wrap line-clamp-5">
                    {gmailConfirmAction.body}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-[#382318]">
                <p>Are you sure you want to move this email to Trash in Gmail?</p>
                <div className="bg-[#F7F3EC] border border-[#E9DFD1] p-3 space-y-1">
                  <div>
                    <strong>Subject:</strong> {gmailConfirmAction.message.subject}
                  </div>
                  <div>
                    <strong>From:</strong> {gmailConfirmAction.message.from}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={gmailBusy}
                onClick={() => setGmailConfirmAction(null)}
                className="px-4 py-2 border border-[#E9DFD1] text-xs font-semibold text-[#382318] hover:border-[#24150F]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={gmailBusy}
                onClick={async () => {
                  if (!gmailToken) return;
                  setGmailBusy(true);
                  setGmailError('');
                  try {
                    if (gmailConfirmAction.type === 'send') {
                      await sendGmailMessage(gmailToken, {
                        to: gmailConfirmAction.to,
                        subject: gmailConfirmAction.subject,
                        body: gmailConfirmAction.body,
                      });
                      setComposeTo('');
                      setComposeSubject('');
                      setComposeBody('');
                      setStatusMsg(`Email sent to ${gmailConfirmAction.to}.`);
                      await refreshGmailInbox();
                    } else {
                      await trashGmailMessage(gmailToken, gmailConfirmAction.message.id);
                      setGmailMessages((prev) =>
                        prev.filter((m) => m.id !== gmailConfirmAction.message.id)
                      );
                      if (selectedGmailMsg?.id === gmailConfirmAction.message.id) {
                        setSelectedGmailMsg(null);
                      }
                      setStatusMsg('Email moved to Gmail Trash.');
                    }
                    setGmailConfirmAction(null);
                  } catch (err: any) {
                    setGmailError(err?.message || 'Gmail action failed.');
                    setGmailConfirmAction(null);
                  } finally {
                    setGmailBusy(false);
                  }
                }}
                className={`px-4 py-2 text-xs font-semibold text-white ${
                  gmailConfirmAction.type === 'trash'
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-[#24150F] hover:bg-[#382318]'
                }`}
              >
                {gmailBusy
                  ? 'Processing...'
                  : gmailConfirmAction.type === 'send'
                  ? 'Confirm & Send'
                  : 'Move to Trash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for Google Sheets Write / Catalog Import Mutations */}
      {sheetsConfirmAction && (
        <div
          className="fixed inset-0 z-50 bg-[#24150F]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E9DFD1] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-xl font-semibold text-[#24150F]">
              {sheetsConfirmAction.type === 'import-products'
                ? 'Confirm Importing Products from Sheet?'
                : 'Confirm Overwriting Google Sheet Tab?'}
            </h3>
            {sheetsConfirmAction.type === 'import-products' ? (
              <div className="space-y-2 text-xs text-[#382318]">
                <p>
                  You are about to add or update{' '}
                  <strong>{sheetsConfirmAction.items.length} product(s)</strong> from tab{' '}
                  <strong>"{sheetsConfirmAction.sheetTitle}"</strong> into your Unity Leather
                  catalog.
                </p>
                <div className="bg-[#F7F3EC] border border-[#E9DFD1] p-3 space-y-1 max-h-40 overflow-y-auto">
                  {sheetsConfirmAction.items.slice(0, 8).map((item, idx) => (
                    <div key={idx}>
                      <span className="font-mono">{item.sku}</span> · {item.name} ({formatBdt(item.priceBdt)})
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-[#382318]">
                <p>
                  This will clear and overwrite tab{' '}
                  <strong>"{sheetsConfirmAction.sheetTitle}"</strong> in spreadsheet{' '}
                  <strong>"{sheetsConfirmAction.spreadsheetTitle}"</strong> with{' '}
                  <strong>
                    {sheetsConfirmAction.rowCount}{' '}
                    {sheetsConfirmAction.type === 'export-products' ? 'product(s)' : 'order(s)'}
                  </strong>
                  .
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={sheetsBusy}
                onClick={() => setSheetsConfirmAction(null)}
                className="px-4 py-2 border border-[#E9DFD1] text-xs font-semibold text-[#382318] hover:border-[#24150F]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sheetsBusy}
                onClick={async () => {
                  if (!gmailToken) return;
                  setSheetsBusy(true);
                  setSheetsError('');
                  try {
                    if (sheetsConfirmAction.type === 'import-products') {
                      let latestProducts: Product[] = allAdminProducts;
                      for (const item of sheetsConfirmAction.items) {
                        const existing = latestProducts.find(
                          (p) => p.sku.toLowerCase() === item.sku.toLowerCase()
                        );
                        const res = await fetch(
                          existing ? `/api/admin/products/${existing.id}` : '/api/admin/products',
                          {
                            method: existing ? 'PUT' : 'POST',
                            headers: adminHeaders(),
                            body: JSON.stringify({
                              sku: item.sku,
                              name: item.name,
                              categoryId: item.categoryId,
                              priceBdt: item.priceBdt,
                              originalPriceBdt: item.originalPriceBdt ?? null,
                              shortDescription: item.shortDescription,
                              isPublished: item.isPublished,
                              ...(item.image ? { images: [item.image] } : {}),
                            }),
                          }
                        );
                        const data = await res.json();
                        if (res.ok && Array.isArray(data.products)) {
                          latestProducts = data.products;
                        }
                      }
                      setAdminProducts(latestProducts);
                      await onRefreshStorefront();
                      setStatusMsg(
                        `Imported ${sheetsConfirmAction.items.length} product(s) from Google Sheets.`
                      );
                    } else {
                      const rows =
                        sheetsConfirmAction.type === 'export-products'
                          ? buildProductsSheetRows(allAdminProducts)
                          : buildOrdersSheetRows(adminOrders);
                      await writeSheetValues(
                        gmailToken,
                        sheetsConfirmAction.spreadsheetId,
                        sheetsConfirmAction.sheetTitle,
                        rows
                      );
                      await loadSelectedTabPreview(sheetsConfirmAction.sheetTitle);
                      setStatusMsg(
                        `Exported ${sheetsConfirmAction.rowCount} record(s) to "${sheetsConfirmAction.sheetTitle}".`
                      );
                    }
                    setSheetsConfirmAction(null);
                  } catch (err: any) {
                    setSheetsError(err?.message || 'Google Sheets sync failed.');
                    setSheetsConfirmAction(null);
                  } finally {
                    setSheetsBusy(false);
                  }
                }}
                className="px-4 py-2 bg-[#24150F] text-white text-xs font-semibold hover:bg-[#382318]"
              >
                {sheetsBusy ? 'Syncing...' : 'Confirm & Sync'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
