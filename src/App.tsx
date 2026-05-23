import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  ShoppingCart, 
  Bot, 
  Search, 
  SlidersHorizontal, 
  Trash2, 
  Plus, 
  Minus, 
  Check, 
  MapPin, 
  Sparkles, 
  ArrowRight, 
  ExternalLink, 
  Truck, 
  Percent, 
  Star, 
  Info, 
  X, 
  ChevronRight, 
  Award,
  Lock,
  Smartphone,
  Layers,
  Sparkle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, CartItem, Order } from './types';
import { PRODUCTS, CATEGORIES, COUPONS } from './data';
import AssistantChat from './components/AssistantChat';

export default function App() {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'storefront' | 'assistant' | 'orders' | 'integration'>('storefront');
  
  // Shopping Catalog States
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [categories, setCategories] = useState<string[]>(CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState(12000); // Expanded maximum price range limit for premium items
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Cart States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<typeof COUPONS[0] | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Checkout Form States
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI / QR Scan');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderSuccessMessage, setOrderSuccessMessage] = useState<Order | null>(null);

  // Simulated Placed Orders Database
  const [orders, setOrders] = useState<Order[]>([]);

  // WooCommerce Client Keys States & Sync Status trackers
  const [wooUrl, setWooUrl] = useState('https://www.emallindia.in');
  const [wooConsumerKey, setWooConsumerKey] = useState('');
  const [wooConsumerSecret, setWooConsumerSecret] = useState('');
  const [isWooConnected, setIsWooConnected] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  // Synced WooCommerce Customers/Users
  const [wooCustomers, setWooCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  // Auto fetch WooCommerce credentials and sync products/users on startup
  useEffect(() => {
    const initCredentialsAndSync = async () => {
      try {
        // Query default credentials (from server env config)
        const credRes = await fetch('/api/woocommerce/default-credentials');
        const credData = await credRes.json();
        
        // Check regional localStorage values for custom client overrides
        const localUrl = localStorage.getItem('WOO_URL');
        const localKey = localStorage.getItem('WOO_CONSUMER_KEY');
        const localSecret = localStorage.getItem('WOO_CONSUMER_SECRET');

        const activeUrl = localUrl || credData.url || 'https://www.emallindia.in';
        const activeKey = localKey || '';
        const activeSecret = localSecret || '';

        setWooUrl(activeUrl);
        setWooConsumerKey(activeKey);
        setWooConsumerSecret(activeSecret);

        // If either local override or backend env contains credentials, launch auto-sync!
        if ((activeKey && activeSecret) || credData.hasEnvCredentials) {
          triggerAutoSync(activeUrl, activeKey, activeSecret);
        } else {
          setConnectionMessage('ℹ️ Using local curated artisan catalog. Register WordPress REST credentials in the Connector tab to sync real-time products.');
        }
      } catch (err) {
        console.warn("WooCommerce initialization error:", err);
      }
    };

    initCredentialsAndSync();
  }, []);

  const triggerAutoSync = async (url: string, key: string, secret: string) => {
    setIsSyncing(true);
    setConnectionMessage('🔄 Background synchronizing real-time WooCommerce products and customer accounts...');
    try {
      // 1. Fetch dynamic products
      const prodRes = await fetch('/api/woocommerce/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, consumerKey: key, consumerSecret: secret })
      });
      const prodData = await prodRes.json();
      
      if (prodData.success && prodData.products) {
        setProducts(prodData.products);
        if (prodData.categories) {
          setCategories(prodData.categories);
        }
        setIsWooConnected(true);
        setConnectionMessage(`✅ Auto-handshake active! Loaded ${prodData.products.length} live WooCommerce items successfully from ${url.replace(/^https?:\/\//, '')}.`);
      }

      // 2. Fetch customers (user profiles)
      const custRes = await fetch('/api/woocommerce/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, consumerKey: key, consumerSecret: secret })
      });
      const custData = await custRes.json();
      if (custData.success && custData.customers) {
        setWooCustomers(custData.customers);
      }
    } catch (err: any) {
      console.warn("WooCommerce background sync failed. Falling back to default mock ranges.", err);
      setConnectionMessage(`⚠️ Sync Standby: Connect WordPress credentials to fetch live WooCommerce catalog items.`);
    } finally {
      setIsSyncing(false);
    }
  };

  const testWooCommerceConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnectionMessage('');
    if (!wooConsumerKey || !wooConsumerSecret) {
      setConnectionMessage('⚠️ Please provide both the Consumer Key & Secret.');
      return;
    }

    setIsSyncing(true);
    setConnectionMessage('🔑 Testing connection handshake and downloading products...');

    try {
      // Run proxy product synchronization
      const prodRes = await fetch('/api/woocommerce/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: wooUrl, consumerKey: wooConsumerKey, consumerSecret: wooConsumerSecret })
      });
      const prodData = await prodRes.json();

      if (prodRes.status !== 200 || !prodData.success) {
        throw new Error(prodData.error || 'Authenication failed on WordPress WooCommerce REST module.');
      }

      setProducts(prodData.products);
      if (prodData.categories) {
        setCategories(prodData.categories);
      }

      // Persist credentials locally
      localStorage.setItem('WOO_URL', wooUrl);
      localStorage.setItem('WOO_CONSUMER_KEY', wooConsumerKey);
      localStorage.setItem('WOO_CONSUMER_SECRET', wooConsumerSecret);

      // Fetch customers to enable live checkout mapping list
      const custRes = await fetch('/api/woocommerce/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: wooUrl, consumerKey: wooConsumerKey, consumerSecret: wooConsumerSecret })
      });
      const custData = await custRes.json();

      let customersFetchedCount = 0;
      if (custRes.status === 200 && custData.success && custData.customers) {
        setWooCustomers(custData.customers);
        customersFetchedCount = custData.customers.length;
      }

      setIsWooConnected(true);
      setConnectionMessage(`✅ Success! Synchronized ${prodData.products.length} products and synced ${customersFetchedCount} user/customer records seamlessly.`);
    } catch (err: any) {
      console.error(err);
      setIsWooConnected(false);
      setConnectionMessage(`❌ Handshake Failed: ${err.message || 'Verify security level, URLs, keys, or server ports.'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Setup sample orders to make the UI look rich on first load
  useEffect(() => {
    const sampleOrder: Order = {
      id: "EM-ORD-4721",
      items: [
        { product: PRODUCTS[0], quantity: 1 },
        { product: PRODUCTS[5], quantity: 1 }
      ],
      total: PRODUCTS[0].price + PRODUCTS[5].price,
      discount: 232,
      finalAmount: PRODUCTS[0].price + PRODUCTS[5].price - 232,
      customerName: "Sanket Kumar",
      customerEmail: "sanket.jmdcomputer@gmail.com",
      shippingAddress: "Flat 405, Block B, Heritage Heights, Dwarka, New Delhi - 110075",
      paymentMethod: "UPI Transfer",
      status: "Processing",
      createdAt: new Date(Date.now() - 3600000 * 2).toLocaleString() // 2 hours ago
    };
    setOrders([sampleOrder]);
  }, []);

  // Live order tracker status advancer simulated loop!
  useEffect(() => {
    const interval = setInterval(() => {
      setOrders(prevOrders => {
        let modified = false;
        const next = prevOrders.map(order => {
          if (order.status === 'Received') {
            modified = true;
            return { ...order, status: 'Processing' as const };
          } else if (order.status === 'Processing') {
            modified = true;
            return { ...order, status: 'Shipped' as const };
          } else if (order.status === 'Shipped') {
            modified = true;
            return { ...order, status: 'Out for Delivery' as const };
          } else if (order.status === 'Out for Delivery') {
            modified = true;
            return { ...order, status: 'Delivered' as const };
          }
          return order;
        });
        return modified ? next : prevOrders;
      });
    }, 20000); // Advance status every 20 seconds for interactive response

    return () => clearInterval(interval);
  }, []);

  // Filter products based on inputs
  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPrice = p.price <= maxPrice;
    const matchesStock = !onlyInStock || p.stock > 0;
    return matchesCategory && matchesSearch && matchesPrice && matchesStock;
  });

  // Cart operations
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    
    // Quick notification trigger in UI
    setIsCartOpen(true);
  };

  const updateQuantity = (id: string, amount: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === id) {
          const freshQty = item.quantity + amount;
          return freshQty > 0 ? { ...item, quantity: Math.min(freshQty, item.product.stock) } : item;
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.product.id !== id));
  };

  // Pricing math calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const cartDiscount = appliedCoupon ? Math.floor((cartSubtotal * appliedCoupon.discountPercent) / 100) : 0;
  const shippingFee = cartSubtotal > 1500 || cartSubtotal === 0 ? 0 : 99; // Free shipping over ₹1500
  const cartTotal = cartSubtotal - cartDiscount + shippingFee;

  // Coupon handling
  const applyCoupon = () => {
    setCouponError('');
    setCouponSuccess('');
    
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    const coupon = COUPONS.find(c => c.code === code);
    if (!coupon) {
      setCouponError('Invalid coupon code. Try EMALLFIRST or INDIA2026!');
      return;
    }

    if (cartSubtotal < coupon.minPurchase) {
      setCouponError(`Minimum purchase of ₹${coupon.minPurchase} is required for this coupon.`);
      return;
    }

    setAppliedCoupon(coupon);
    setCouponSuccess(`Coupon Applied! Saved ${coupon.discountPercent}% off on items.`);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerEmail || !shippingAddress) {
      alert("Please fill out all required shipping details.");
      return;
    }

    const newOrder: Order = {
      id: `EM-ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      items: [...cart],
      total: cartSubtotal,
      discount: cartDiscount,
      finalAmount: cartTotal,
      customerName,
      customerEmail,
      shippingAddress,
      paymentMethod,
      status: 'Received',
      createdAt: new Date().toLocaleString()
    };

    // Update state
    setOrders(prev => [newOrder, ...prev]);
    setOrderSuccessMessage(newOrder);
    setCart([]);
    setAppliedCoupon(null);
    setCouponCode('');
    setIsCheckingOut(false);
  };



  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased flex flex-col">
      
      {/* Promotion Announcement Bar */}
      <div className="bg-emerald-950 text-emerald-100 text-[11px] sm:text-xs py-2 px-4 font-mono font-medium tracking-wider flex items-center justify-between border-b border-emerald-900">
        <div className="flex items-center gap-2 mx-auto sm:mx-0">
          <Sparkle className="w-3.5 h-3.5 text-amber-400 rotate-12 animate-pulse" />
          <span>FESTIVE SPECIAL: Flat 15% OFF with code <strong className="text-amber-300 font-bold">EMALLFIRST</strong></span>
        </div>
        <div className="hidden sm:flex items-center gap-4">
          <span>📦 Free Delivery on orders over ₹1,500</span>
          <span>⚡ Cash on Delivery / UPI accepted</span>
        </div>
      </div>

      {/* Main Elegant Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Visual Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('storefront')}>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-emerald-800 to-teal-950 flex items-center justify-center text-white shadow-md relative overflow-hidden transition-transform hover:scale-105">
                <div className="absolute -right-2 -bottom-2 w-6 h-6 bg-amber-400/20 rounded-full" />
                <ShoppingBag className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-xl font-bold tracking-tight text-slate-900">eMall India</span>
                  <span className="bg-amber-100 border border-amber-300 text-amber-900 text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">WOO</span>
                </div>
                <p className="text-[10px] text-gray-500 font-mono mt-0.5 tracking-wider uppercase">Online Handwork & Tech</p>
              </div>
            </div>

            {/* Premium Header Navigation */}
            <nav className="hidden md:flex items-center gap-1.5 bg-slate-100 p-1.2 rounded-xl border border-gray-200">
              <button
                onClick={() => setActiveTab('storefront')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  activeTab === 'storefront' 
                    ? 'bg-white text-emerald-950 shadow-xs border-b border-emerald-800/10' 
                    : 'text-gray-600 hover:text-slate-900'
                }`}
              >
                Storefront Catalog
              </button>
              
              <button
                onClick={() => setActiveTab('assistant')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 ${
                  activeTab === 'assistant'
                    ? 'bg-emerald-800 text-white shadow-xs' 
                    : 'text-gray-600 hover:text-slate-900'
                }`}
              >
                <Bot className="w-3.5 h-3.5 text-amber-400" /> eMall AI Guide
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 ${
                  activeTab === 'orders'
                    ? 'bg-white text-emerald-950 shadow-xs border-b border-emerald-800/10' 
                    : 'text-gray-600 hover:text-slate-900'
                }`}
              >
                <Truck className="w-3.5 h-3.5" /> Placed Orders
                {orders.length > 0 && (
                  <span className="bg-emerald-100 text-emerald-850 font-mono text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                    {orders.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('integration')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 ${
                  activeTab === 'integration'
                    ? 'bg-white text-emerald-950 shadow-xs border-b border-emerald-800/10' 
                    : 'text-gray-600 hover:text-slate-900'
                }`}
              >
                WooCommerce Connector
              </button>
            </nav>

            {/* Shopping Cart Trigger */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative bg-slate-100 hover:bg-slate-200 text-slate-800 w-11 h-11 rounded-full flex items-center justify-center border border-gray-200 transition-colors focus:outline-hidden"
              >
                <ShoppingCart className="w-5 h-5" />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1.5 bg-amber-500 text-white text-[10px] font-mono font-bold w-5.5 h-5.5 rounded-full flex items-center justify-center animate-pulse border-2 border-white">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                )}
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* Mobile Sticky Navigation (Visible on small screens) */}
      <div className="md:hidden bg-white border-b border-gray-200 p-2 overflow-x-auto whitespace-nowrap flex items-center gap-1">
        <button
          onClick={() => setActiveTab('storefront')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'storefront' ? 'bg-emerald-900 text-white' : 'text-gray-600 hover:bg-slate-50'
          }`}
        >
          Catalog
        </button>
        <button
          onClick={() => setActiveTab('assistant')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
            activeTab === 'assistant' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-gray-600 hover:bg-slate-50'
          }`}
        >
          <Bot className="w-3.5 h-3.5" /> AI Guide
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
            activeTab === 'orders' ? 'bg-emerald-900 text-white' : 'text-gray-600 hover:bg-slate-50'
          }`}
        >
          Orders
          {orders.length > 0 && (
            <span className="bg-emerald-100 text-emerald-900 font-mono text-[9px] w-3.5 h-3.5 rounded-full flex items-center justify-center">{orders.length}</span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('integration')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'integration' ? 'bg-emerald-900 text-white' : 'text-gray-600 hover:bg-slate-50'
          }`}
        >
          Woo Connection
        </button>
      </div>

      {/* MAIN VIEW CONTROLLER */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnimatePresence mode="wait">
          
          {/* VIEW: CATALOGUE STOREFRONT */}
          {activeTab === 'storefront' && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              {/* Promo Banner / Hero Visual Spot */}
              <div className="bg-gradient-to-tr from-emerald-900 via-emerald-950 to-teal-950 text-white rounded-3xl p-6 sm:p-10 relative overflow-hidden shadow-xs border border-emerald-800">
                <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-200 via-emerald-800 to-teal-950 hidden md:block" />
                <div className="relative z-10 max-w-2xl space-y-4">
                  <div className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-full text-[10px] sm:text-xs font-mono uppercase font-bold tracking-wider">
                    <Award className="w-3.5 h-3.5 text-amber-400" /> Moradabad & Jaipur Craftsmen Direct
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-none">
                    eMall India Storefront Companion App
                  </h1>
                  <p className="text-emerald-150 text-sm sm:text-base leading-relaxed">
                    Designed as a modern, native-feel retail companion for the WordPress WooCommerce platform. Order artisanal copperware, pure Kashmir warm Pashmina drapes, active noise buds, and organic hand-painted Clayware with real-time support.
                  </p>
                  
                  {/* Action Link Row */}
                  <div className="pt-2 flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => setActiveTab('assistant')}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
                    >
                      <Bot className="w-4 h-4" /> Consult eMall AI Personal Assistant
                    </button>
                    <a
                      href="https://www.emallindia.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
                    >
                      Visit Parent Website <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>

              {/* SEARCH & FILTER CONTROLLER BOX */}
              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-6">
                <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                  
                  {/* Search text */}
                  <div className="relative w-full lg:max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
                    <input
                      type="text"
                      className="w-full bg-slate-50 border border-gray-250 rounded-xl pl-11 pr-4 py-2.5 text-sm outline-hidden focus:bg-white focus:border-emerald-800 focus:ring-1 focus:ring-emerald-800 transition-all text-slate-800 placeholder:text-gray-400"
                      placeholder="Search general products, copper mugs, Kashmiri shawls..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-800 text-xs"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Filter Sliders Header */}
                  <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto justify-start lg:justify-end">
                    
                    {/* Max Price Slider */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider font-mono">Price Limit:</span>
                      <input
                        type="range"
                        min="500"
                        max="6000"
                        step="250"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                        className="accent-emerald-800 cursor-pointer w-28 sm:w-36 h-1 bg-gray-200 rounded-lg appearance-none"
                      />
                      <span className="text-xs font-mono font-bold bg-slate-100 px-2.5 py-1 rounded border border-gray-200 text-emerald-900">
                        ₹{maxPrice}+
                      </span>
                    </div>

                    {/* Stock status toggle */}
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={onlyInStock}
                        onChange={(e) => setOnlyInStock(e.target.checked)}
                        className="accent-emerald-800 w-4 o-4 rounded border-gray-350"
                      />
                      <span className="text-xs text-slate-700 font-semibold uppercase font-mono tracking-wider">In Stock Only</span>
                    </label>

                  </div>

                </div>

                {/* Main Category Filter Tabs */}
                <div className="border-t border-gray-150 pt-4 overflow-x-auto whitespace-nowrap scrollbar-none no-scrollbar flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-bold uppercase font-mono tracking-wider mr-2">Category:</span>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                        selectedCategory === cat
                          ? 'bg-emerald-800 text-white shadow-xs'
                          : 'bg-slate-100 text-gray-600 hover:bg-slate-200 hover:text-slate-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* PRODUCTS CATALOG GRID OR EMPTY STATE */}
              {filteredProducts.length === 0 ? (
                <div className="bg-slate-100 border border-gray-200 rounded-3xl p-16 text-center max-w-xl mx-auto">
                  <SlidersHorizontal className="w-12 h-12 text-gray-450 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-slate-800">No Stores Items Matched Filters</h3>
                  <p className="text-sm text-gray-500 mt-2">
                    Try adjusting your category tabs, reducing search query text, or moving the price slider values.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                      setMaxPrice(6000);
                      setOnlyInStock(false);
                    }}
                    className="mt-5 inline-flex items-center gap-2 bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-xl hover:bg-emerald-950 transition-colors"
                  >
                    Reset Active Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((p) => (
                    <div 
                      key={p.id}
                      className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden hover:shadow-md hover:border-gray-300 transition-all flex flex-col justify-between group"
                    >
                      <div>
                        {/* Image banner */}
                        <div className="relative pt-[70%] overflow-hidden bg-slate-100">
                          <img
                            src={p.imageUrl}
                            alt={p.title}
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {p.isFeatured && (
                            <span className="absolute top-3 left-3 bg-amber-500 text-slate-950 text-[9px] font-mono font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                              <Sparkles className="w-2.5 h-2.5" /> Best Seller
                            </span>
                          )}
                          <span className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-xs text-[10px] font-bold text-slate-900 px-2.5 py-1 rounded-lg border border-gray-100 shadow-xs">
                            {p.category}
                          </span>
                        </div>

                        {/* Product parameters */}
                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center gap-1.5 text-xs text-amber-600 font-bold">
                            <span className="flex items-center gap-0.5"><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {p.rating}</span>
                            <span className="text-gray-400 font-medium font-sans">({p.reviewCount} user feedback)</span>
                          </div>

                          <h3 
                            className="text-base font-bold text-slate-900 transition-colors hover:text-emerald-900 cursor-pointer line-clamp-1"
                            onClick={() => setSelectedProduct(p)}
                          >
                            {p.title}
                          </h3>
                          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                            {p.description}
                          </p>
                        </div>
                      </div>

                      {/* Buy Action strip */}
                      <div className="px-5 pb-5 pt-2 border-t border-gray-100 flex items-center justify-between mt-auto">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-gray-450 uppercase font-mono font-bold tracking-wider leading-none">Price</span>
                          <span className="text-lg font-mono font-extrabold text-slate-900">₹{p.price}</span>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedProduct(p)}
                            className="text-xs text-gray-600 bg-slate-100 border border-gray-200 px-3.5 py-2.5 rounded-xl font-bold hover:bg-slate-200 hover:text-slate-950 transition-colors"
                          >
                            Details
                          </button>
                          <button
                            onClick={() => addToCart(p)}
                            className="text-xs px-3.5 py-2.5 rounded-xl font-bold bg-emerald-800 hover:bg-emerald-950 text-white transition-all flex items-center gap-1"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" /> Shop Add
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Promo code visual banner */}
              <div className="border border-amber-300 bg-amber-50/50 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center gap-4 sm:gap-6 justify-between mt-12 shadow-2xs">
                <div className="flex items-center gap-4 text-center md:text-left">
                  <div className="w-12 h-12 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 flex-shrink-0">
                    <Percent className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">Have an active emallindia.in coupon code?</h3>
                    <p className="text-xs text-slate-600 mt-1">Select code below or enter during checkouts to activate automated eMall India club discounts.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full md:w-auto">
                  {COUPONS.map((cp) => (
                    <button
                      key={cp.code}
                      onClick={() => {
                        setCouponCode(cp.code);
                        setAppliedCoupon(cp);
                        setCouponSuccess(`Applied: ${cp.description}`);
                        setCouponError('');
                        setIsCartOpen(true);
                      }}
                      className="bg-white border border-amber-250 cursor-pointer active:scale-95 transition-all text-gray-800 hover:bg-amber-100 py-2.5 px-3 rounded-xl flex flex-col items-center justify-center text-center shadow-2xs"
                    >
                      <span className="text-xs font-mono font-bold text-amber-900 tracking-wider font-extrabold uppercase">{cp.code}</span>
                      <span className="text-[10px] text-amber-800 font-semibold">{cp.discountPercent}% Off</span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* VIEW: AI ASSISTANT CHAT */}
          {activeTab === 'assistant' && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="bg-white border border-gray-150 rounded-3xl p-6 sm:p-8 shadow-sm">
                <div className="max-w-2xl mx-auto text-center space-y-2 mb-6">
                  <h2 className="text-2xl font-bold text-slate-900 flex items-center justify-center gap-2">
                    <Bot className="w-6 h-6 text-emerald-800" /> Consult eMall India AI Assistant
                  </h2>
                  <p className="text-sm text-gray-500">
                    Query materials, ask for active promotional rates, explore historical Moradabad brass casting specs or ask Jaipur terracotta kulhad questions. Powered directly by Google Gemini.
                  </p>
                </div>
                
                <div className="max-w-4xl mx-auto">
                  <AssistantChat 
                    onAddProductToCart={(prod) => {
                      addToCart(prod);
                      setIsCartOpen(true);
                    }}
                    onSelectProduct={(prod) => setSelectedProduct(prod)}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* VIEW: PLACED ORDERS HISTORY */}
          {activeTab === 'orders' && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="bg-white border border-gray-150 rounded-3xl p-6 sm:p-8 shadow-sm">
                <h2 className="text-2xl font-bold text-slate-900 mb-2 flex items-center gap-2">
                  <Truck className="w-6 h-6 text-emerald-800" /> Active Order Trackers
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-6">
                  This represents simulated checkout states linked to order payloads in real-time. Statuses advance dynamically from <strong>Received</strong> to <strong>Delivered</strong> over time.
                </p>

                {orders.length === 0 ? (
                  <div className="text-center py-16 bg-slate-50 border border-gray-200 rounded-2xl max-w-lg mx-auto">
                    <ShoppingBag className="w-12 h-12 text-gray-450 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800">No Placed Orders Found</h3>
                    <p className="text-xs text-gray-500 mt-1">Please add items to your shopping cart and place a simulated checkout order!</p>
                    <button 
                      onClick={() => setActiveTab('storefront')}
                      className="mt-4 bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-xl hover:bg-emerald-950 transition-colors"
                    >
                      Browse Store products
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {orders.map((o) => {
                      const getStatusColor = (st: string) => {
                        switch (st) {
                          case 'Received': return 'bg-blue-100 text-blue-800 border-blue-200';
                          case 'Processing': return 'bg-amber-100 text-amber-800 border-amber-200';
                          case 'Shipped': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
                          case 'Out for Delivery': return 'bg-purple-100 text-purple-800 border-purple-200';
                          case 'Delivered': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
                          default: return 'bg-gray-100 text-gray-800';
                        }
                      };

                      // Visual progress marker indicator
                      const getProgressStep = (st: string) => {
                        switch (st) {
                          case 'Received': return 1;
                          case 'Processing': return 2;
                          case 'Shipped': return 3;
                          case 'Out for Delivery': return 4;
                          case 'Delivered': return 5;
                          default: return 1;
                        }
                      };

                      const currentStep = getProgressStep(o.status);

                      return (
                        <div key={o.id} className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
                          {/* Order banner head */}
                          <div className="p-4 bg-slate-50 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-200">
                            <div>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">ORDER ID</p>
                              <p className="text-sm font-mono font-black text-slate-900">{o.id}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">PLACED ON</p>
                              <p className="text-xs font-semibold text-gray-700">{o.createdAt}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">TOTAL COMPLETED</p>
                              <p className="text-sm font-mono font-black text-emerald-800">₹{o.finalAmount}</p>
                            </div>
                            <div>
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(o.status)}`}>
                                ● {o.status}
                              </span>
                            </div>
                          </div>

                          {/* Order Body Details */}
                          <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            {/* Products summary list */}
                            <div className="lg:col-span-7 space-y-4">
                              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest font-mono">Items Ordered:</h4>
                              <div className="space-y-2.5">
                                {o.items.map(item => (
                                  <div key={item.product.id} className="flex gap-3 bg-slate-50 p-2.5 rounded-xl border border-gray-150">
                                    <img src={item.product.imageUrl} alt={item.product.title} className="w-12 h-12 object-cover rounded-lg border border-gray-200 flex-shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <h5 className="text-xs font-bold line-clamp-1 text-slate-950">{item.product.title}</h5>
                                      <p className="text-[11px] text-gray-500 mt-0.5">{item.product.category}</p>
                                      <div className="flex items-center justify-between text-xs font-mono font-semibold text-slate-900 mt-1">
                                        <span>Quantity: {item.quantity}</span>
                                        <span>₹{item.product.price} each</span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Client & Shipping Metadata */}
                            <div className="lg:col-span-5 bg-slate-50/50 p-4 rounded-xl border border-gray-150 space-y-3.5">
                              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-widest font-mono">Delivery Address & Payment</h4>
                              
                              <div className="text-xs space-y-1 text-gray-700 leading-normal">
                                <p className="font-bold text-slate-950">{o.customerName}</p>
                                <p className="font-medium text-gray-500">{o.customerEmail}</p>
                                <p className="mt-1.5 flex gap-1 items-start text-gray-600">
                                  <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" /> {o.shippingAddress}
                                </p>
                              </div>

                              <div className="border-t border-gray-200 pt-3 flex gap-2 justify-between items-center text-xs">
                                <span className="text-gray-400 font-semibold font-mono">METHOD:</span>
                                <span className="font-mono bg-white border border-gray-150 rounded px-2 py-0.5 font-bold text-slate-900">{o.paymentMethod}</span>
                              </div>
                            </div>

                          </div>

                          {/* Dynamic tracking bar map */}
                          <div className="bg-slate-50 px-5 py-4 border-t border-gray-150">
                            <div className="flex justify-between text-[10px] sm:text-xs text-gray-400 font-mono font-bold uppercase tracking-wider mb-3">
                              <span>Order Process milestones</span>
                              <span className="text-emerald-800">Auto-Tracking Active</span>
                            </div>
                            
                            <div className="relative">
                              {/* Horizontal Gray track bar */}
                              <div className="absolute top-2.5 left-2 right-2 h-1 bg-gray-200" />
                              {/* Horizontal completed green track bar */}
                              <div 
                                className="absolute top-2.5 h-1 bg-emerald-800 transition-all duration-1000" 
                                style={{ 
                                  left: '2%', 
                                  width: `${currentStep === 1 ? '0%' : currentStep === 2 ? '25%' : currentStep === 3 ? '52%' : currentStep === 4 ? '78%' : '96%'}` 
                                }} 
                              />

                              {/* Progress Nodes mapping */}
                              <div className="relative flex justify-between">
                                {[
                                  { label: 'Received', step: 1 },
                                  { label: 'Processing', step: 2 },
                                  { label: 'Shipped', step: 3 },
                                  { label: 'Out for Delivery', step: 4 },
                                  { label: 'Delivered', step: 5 }
                                ].map((node) => (
                                  <div key={node.step} className="flex flex-col items-center">
                                    <div 
                                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center font-mono font-black text-[10px] transition-all relative z-10 ${
                                        currentStep >= node.step
                                          ? 'bg-emerald-800 border-emerald-900 text-white scale-110 shadow-xs'
                                          : 'bg-white border-gray-300 text-gray-400'
                                      }`}
                                    >
                                      {currentStep > node.step ? '✓' : node.step}
                                    </div>
                                    <span className={`text-[9px] sm:text-[10px] font-sans font-bold mt-2 text-center transition-colors ${
                                      currentStep >= node.step ? 'text-emerald-990 font-black' : 'text-gray-400'
                                    }`}>
                                      {node.label}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* VIEW: INTEGRATION CONSOLE */}
          {activeTab === 'integration' && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="bg-white border border-gray-150 rounded-3xl p-6 sm:p-8 shadow-sm">
                <div className="flex flex-col lg:flex-row gap-8 items-start">
                  
                  {/* Left segment - Info instructions */}
                  <div className="flex-1 space-y-5">
                    <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                      <Smartphone className="w-6 h-6 text-emerald-800" /> WordPress WooCommerce Setup
                    </h2>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      This mobile-first React companion is configured to map seamlessly with WordPress centers. If you own `www.emallindia.in` or similar platforms, use the standard WordPress REST Client credentials below to synchronize products automatically.
                    </p>

                    <div className="bg-slate-50 border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-4">
                      <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-widest font-mono flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-emerald-800" /> Checklist: Generate WooCommerce REST Client Credentials
                      </h4>
                      
                      <ol className="list-decimal list-inside text-xs text-slate-700 space-y-3 pl-1">
                        <li>
                          Log in to your <strong>WordPress Dashboard</strong>.
                        </li>
                        <li>
                          Navigate to <strong className="text-teal-950">WooCommerce &gt; Settings &gt; Advanced &gt; REST API</strong>.
                        </li>
                        <li>
                          Click <strong className="text-teal-950">Add Key</strong>. Provide a descriptive name like "eMall Client App".
                        </li>
                        <li>
                          Select your user level and set Permissions to <strong className="text-emerald-900 font-bold">Read/Write</strong>.
                        </li>
                        <li>
                          Click <strong className="text-teal-950">Generate API Key</strong>. Copy the generated <strong>Consumer Key (ck_)</strong> and <strong>Consumer Secret (cs_)</strong>.
                        </li>
                      </ol>
                    </div>

                    <div className="flex gap-4 p-4 border border-teal-100 bg-teal-50/50 rounded-xl">
                      <Lock className="w-5 h-5 text-teal-800 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold text-teal-950">Is my credentials stored securely?</h4>
                        <p className="text-[11px] text-teal-900 mt-1">Yes, client connections are managed fully client-side during session simulation and proxy queries are protected using standard TLS protocols.</p>
                      </div>
                    </div>
                  </div>

                  {/* Right segment - Syncing console fields */}
                  <div className="w-full lg:w-96 bg-slate-50/50 border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-5 flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider font-mono">Sync Handshake Console</h3>
                      {isWooConnected && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full animate-pulse border border-emerald-250">
                          Live Sync
                        </span>
                      )}
                    </div>
                    
                    <form onSubmit={testWooCommerceConnect} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 font-mono">WordPress URL</label>
                        <input 
                          type="url" 
                          required 
                          disabled={isSyncing}
                          value={wooUrl} 
                          onChange={(e) => setWooUrl(e.target.value)}
                          className="w-full bg-white border border-gray-250 rounded-xl px-3.5 py-2.5 text-sm outline-hidden focus:border-emerald-800 transition-colors text-slate-800 font-mono disabled:opacity-60"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 font-mono">Consumer Key (ck_...)</label>
                        <input 
                          type="text" 
                          placeholder="ck_721d7b..." 
                          required
                          disabled={isSyncing}
                          value={wooConsumerKey} 
                          onChange={(e) => setWooConsumerKey(e.target.value)}
                          className="w-full bg-white border border-gray-250 rounded-xl px-3.5 py-2.5 text-sm outline-hidden focus:border-emerald-800 transition-colors text-slate-800 font-mono disabled:opacity-60"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 font-mono">Consumer Secret (cs_...)</label>
                        <input 
                          type="password" 
                          placeholder="cs_91b7d5..." 
                          required
                          disabled={isSyncing}
                          value={wooConsumerSecret} 
                          onChange={(e) => setWooConsumerSecret(e.target.value)}
                          className="w-full bg-white border border-gray-250 rounded-xl px-3.5 py-2.5 text-sm outline-hidden focus:border-emerald-800 transition-colors text-slate-800 font-mono disabled:opacity-60"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSyncing}
                        className="w-full bg-emerald-800 hover:bg-emerald-950 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm shadow-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-wait"
                      >
                        <Layers className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                        {isSyncing ? 'Synchronizing eMall...' : 'Sync Products & Customers'}
                      </button>
                    </form>

                    {connectionMessage && (
                      <div className="p-3 bg-white border border-gray-200 rounded-xl text-xs text-slate-700 leading-normal font-mono">
                        {connectionMessage}
                      </div>
                    )}

                    {/* Dashboard: Sync user/customer account profiles */}
                    {isWooConnected && wooCustomers.length > 0 && (
                      <div className="border-t border-gray-200 pt-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider font-mono">
                            👥 Synced Customers ({wooCustomers.length})
                          </h4>
                          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">Auto Swapped</span>
                        </div>
                        <p className="text-[10px] text-gray-500 leading-normal">
                          Select a customer retrieved from your WordPress WooCommerce server to automatically populate billing profiles.
                        </p>
                        
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {wooCustomers.map((cust) => (
                            <div 
                              key={cust.id}
                              className={`p-3 rounded-xl border text-left transition-all relative ${
                                selectedCustomerId === cust.id 
                                  ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-300' 
                                  : 'bg-white border-gray-200 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <div className="min-w-0 flex-1">
                                  <h5 className="text-xs font-bold text-slate-900 truncate">{cust.name}</h5>
                                  <p className="text-[10px] text-gray-400 font-mono truncate">{cust.email}</p>
                                  <p className="text-[10px] text-slate-600 mt-1 line-clamp-1">{cust.address}</p>
                                </div>
                                <button
                                  onClick={() => {
                                    setSelectedCustomerId(cust.id);
                                    setCustomerName(cust.name);
                                    setCustomerEmail(cust.email);
                                    setShippingAddress(cust.address);
                                  }}
                                  className={`ml-2 text-[9px] font-mono font-bold uppercase px-2 py-1 rounded transition-colors ${
                                    selectedCustomerId === cust.id
                                      ? 'bg-emerald-800 text-white'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {selectedCustomerId === cust.id ? 'Active' : 'Set Active'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-400 mt-16 border-t border-slate-950 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-black">e</div>
                <span className="text-white font-bold text-base tracking-tight">eMall India Companion</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Premium multi-category companion client built for modern Indian eCommerce. Synchronize catalogs, process secure orders, and consult AI.
              </p>
            </div>

            <div>
              <h4 className="text-white text-xs font-bold uppercase tracking-wider font-mono mb-4">Supported Ranges</h4>
              <ul className="text-xs space-y-2.5">
                <li>Traditional Crafts & Brass</li>
                <li>Heritage Kashmiri Handloom</li>
                <li>Pure Jaipur Terracotta Mugs</li>
                <li>Smart Lifestyle Wear</li>
              </ul>
            </div>

            <div>
              <h4 className="text-white text-xs font-bold uppercase tracking-wider font-mono mb-4">Active Coupons</h4>
              <ul className="text-[11px] font-mono space-y-2 text-slate-500">
                <li><strong className="text-amber-500 font-semibold">EMALLFIRST</strong> - Flat 15% OFF</li>
                <li><strong className="text-amber-500 font-semibold">INDIA2026</strong> - Flat 20% OFF (₹2k+)</li>
                <li><strong className="text-amber-500 font-semibold">FESTIVE10</strong> - Flat 10% OFF</li>
              </ul>
            </div>

            <div>
              <h4 className="text-white text-xs font-bold uppercase tracking-wider font-mono mb-4">Acoustics & Tech</h4>
              <p className="text-xs leading-relaxed text-slate-500">
                Handcrafted under rigid specifications to promote regional artisans and heritage metal weavers across India. 100% Secure SSL simulated environment.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-800/80 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p>&copy; {new Date().getFullYear()} eMall India. All Rights Reserved. Designed for parent store, www.emallindia.in.</p>
            <div className="flex gap-4">
              <a href="https://www.emallindia.in" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors flex items-center gap-1">Store Site <ExternalLink className="w-3 h-3" /></a>
              <span className="text-slate-700">|</span>
              <span className="font-mono text-slate-600">v1.2.0-secure</span>
            </div>
          </div>
        </div>
      </footer>

      {/* OVERLAY DRAWER: SELECTED PRODUCT DETAILS MODAL */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-gray-150"
            >
              <div className="relative h-64 sm:h-80 bg-slate-150">
                <img src={selectedProduct.imageUrl} alt={selectedProduct.title} className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="absolute top-4 right-4 bg-black/55 text-white hover:bg-black/80 w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Detail body parameters */}
              <div className="p-6 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <span className="bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold px-2.5 py-1 rounded-full uppercase font-mono tracking-wider">
                    {selectedProduct.category}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900">{selectedProduct.title}</h3>
                  
                  <div className="flex items-center gap-3 text-xs sm:text-sm font-sans text-amber-600 font-semibold">
                    <span className="flex items-center gap-0.5"><Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {selectedProduct.rating}</span>
                    <span>•</span>
                    <span className="text-gray-500 font-medium">({selectedProduct.reviewCount} customer reviews)</span>
                    <span>•</span>
                    <span className={selectedProduct.stock > 0 ? "text-emerald-700" : "text-red-500"}>
                      {selectedProduct.stock > 0 ? `In Stock (${selectedProduct.stock} units)` : "Out of Stock"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono">Product Profile:</h4>
                  <p className="text-sm text-slate-700 leading-relaxed font-sans mt-1.5">{selectedProduct.description}</p>
                </div>

                {/* Technical dynamic specifications table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest font-mono">Detailed Specifications:</h4>
                  <div className="border border-gray-200 rounded-xl overflow-hidden text-xs">
                    {Object.entries(selectedProduct.specifications).map(([key, val], idx) => (
                      <div key={key} className={`flex justify-between p-3 border-b border-gray-100 ${idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'}`}>
                        <span className="font-mono text-gray-400 font-bold uppercase">{key}</span>
                        <span className="font-medium text-slate-900 text-right">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Drawer bottom buttons */}
                <div className="border-t border-gray-150 pt-5 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-400 uppercase font-mono font-bold tracking-wider leading-none">Price Total</span>
                    <span className="text-2xl font-mono font-semibold text-slate-900">₹{selectedProduct.price}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedProduct(null)}
                      className="text-xs border border-gray-250 text-gray-700 hover:bg-slate-50 font-bold px-4 py-2.5 rounded-xl transition-colors"
                    >
                      Close Details
                    </button>
                    <button
                      onClick={() => {
                        addToCart(selectedProduct);
                        setSelectedProduct(null);
                      }}
                      className="text-xs bg-emerald-800 hover:bg-emerald-950 text-white font-bold px-5 py-2.5 rounded-xl shadow-xs flex items-center gap-2"
                    >
                      <ShoppingCart className="w-4 h-4" /> Add to Shopping Cart
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* OVERLAY DRAWER: SHOPPING CART SLIDE PANEL */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50">
            {/* Backdrop cover */}
            <div 
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setIsCartOpen(false)}
            />
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="absolute right-0 top-0 bottom-0 max-w-sm sm:max-w-md w-full bg-white shadow-2xl flex flex-col justify-between border-l border-gray-250"
            >
              
              {/* Drawer header */}
              <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-slate-55">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-emerald-800" />
                  <h3 className="text-base font-extrabold text-slate-900">Your Shopping Cart</h3>
                  <span className="bg-emerald-100 text-emerald-900 font-mono text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="text-gray-400 hover:text-slate-900 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cart contents wrapper */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                
                {/* Promo Code Alerts in panel */}
                {couponSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-250 rounded-xl text-xs text-emerald-900 flex items-center justify-between gap-1">
                    <span>{couponSuccess}</span>
                    <button onClick={() => { setCouponSuccess(''); setAppliedCoupon(null); }} className="text-emerald-700 hover:text-emerald-900">✕</button>
                  </div>
                )}

                {cart.length === 0 ? (
                  <div className="text-center py-16 px-4">
                    <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h4 className="font-bold text-slate-800">Your Cart is Currently Empty</h4>
                    <p className="text-xs text-gray-500 mt-2 max-w-xs mx-auto leading-normal">
                      Discover amazing handloom Kashmir shawls, copper water storage carves or Bluetooth widgets in our eMall India catalogue.
                    </p>
                    <button
                      onClick={() => { setIsCartOpen(false); setActiveTab('storefront'); }}
                      className="mt-6 bg-emerald-800 text-white font-bold text-xs px-5 py-2.5 rounded-xl hover:bg-emerald-950 transition-colors"
                    >
                      Start Shopping Browse
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {cart.map((item) => (
                      <div 
                        key={item.product.id}
                        className="flex gap-3 bg-slate-50 border border-gray-200 rounded-xl p-3 relative group"
                      >
                        {/* image */}
                        <img 
                          src={item.product.imageUrl} 
                          alt={item.product.title} 
                          className="w-16 h-16 object-cover rounded-lg border border-gray-250 flex-shrink-0"
                        />
                        
                        {/* parameters */}
                        <div className="flex-1 min-w-0 pr-6">
                          <h4 className="text-xs font-bold text-slate-950 line-clamp-1">{item.product.title}</h4>
                          <p className="text-[10px] text-gray-500 font-medium font-sans mt-0.5">{item.product.category}</p>
                          <p className="text-xs font-mono font-extrabold text-emerald-805 mt-1">₹{item.product.price}</p>
                          
                          {/* Quantity selector */}
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              onClick={() => updateQuantity(item.product.id, -1)}
                              className="w-6 h-6 rounded-md bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 flex items-center justify-center font-bold"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono text-xs font-extrabold text-slate-800 w-5 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.product.id, 1)}
                              className="w-6 h-6 rounded-md bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 flex items-center justify-center font-bold"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* trash bin absolute top-right */}
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="absolute top-2 right-2 text-gray-450 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Checkout Placement & Calculations Footer block */}
              {cart.length > 0 && (
                <div className="p-5 border-t border-gray-200 bg-slate-50 space-y-4">
                  {/* Coupon entry form */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider font-mono">Apply Coupon Code</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. EMALLFIRST"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        className="flex-1 bg-white border border-gray-250 rounded-lg px-3 py-1.5 text-xs outline-hidden focus:border-emerald-800 uppercase font-mono font-bold"
                      />
                      <button
                        onClick={applyCoupon}
                        className="bg-slate-200 hover:bg-slate-350 text-slate-800 text-xs font-bold px-4 py-1.5 rounded-lg border border-gray-300 transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && <p className="text-[10px] text-red-500 font-semibold font-mono">{couponError}</p>}
                  </div>

                  {/* Receipt totals table */}
                  <div className="space-y-2 text-xs border-t border-gray-200/80 pt-3">
                    <div className="flex justify-between text-gray-500 font-medium">
                      <span>Cart Subtotal</span>
                      <span className="font-mono font-bold text-slate-800">₹{cartSubtotal}</span>
                    </div>

                    {cartDiscount > 0 && (
                      <div className="flex justify-between text-emerald-800 font-bold">
                        <span>Coupon Discount ({appliedCoupon?.discountPercent}%)</span>
                        <span className="font-mono">-₹{cartDiscount}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-gray-500 font-medium">
                      <span>Standard Shipping</span>
                      <span className="font-mono text-slate-800">
                        {shippingFee === 0 ? <strong className="text-emerald-700 font-bold">FREE</strong> : `₹${shippingFee}`}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t border-dashed border-gray-300 pt-2.5">
                      <span className="uppercase tracking-wider font-mono text-slate-650">Grand Total</span>
                      <span className="font-mono text-emerald-900 text-base font-black">₹{cartTotal}</span>
                    </div>
                  </div>

                  {/* Checkout Stage Controller */}
                  {!isCheckingOut ? (
                    <button
                      onClick={() => setIsCheckingOut(true)}
                      className="w-full bg-emerald-800 hover:bg-emerald-950 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm tracking-wide shadow-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      Proceed to Placed simulated order <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="border border-emerald-300 bg-white rounded-xl p-4 space-y-4 shadow-sm">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-widest font-mono">Shipping & Payment:</h4>
                        <button onClick={() => setIsCheckingOut(false)} className="text-xs text-gray-400 hover:text-slate-800 underline">Back</button>
                      </div>

                      <form onSubmit={handleCheckoutSubmit} className="space-y-3">
                        {wooCustomers.length > 0 && (
                          <div className="bg-emerald-50/50 border border-emerald-150 p-2 rounded-lg space-y-1">
                            <label className="block text-[9px] font-black text-emerald-900 uppercase tracking-widest font-mono">
                              👤 Sync WooCommerce billing profile
                            </label>
                            <select
                              value={selectedCustomerId}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSelectedCustomerId(val);
                                const found = wooCustomers.find(c => c.id === val);
                                if (found) {
                                  setCustomerName(found.name);
                                  setCustomerEmail(found.email);
                                  setShippingAddress(found.address);
                                }
                              }}
                              className="w-full bg-white border border-emerald-250 rounded-md px-2 py-1 text-[11px] text-emerald-950 font-semibold cursor-pointer outline-hidden"
                            >
                              <option value="">-- Choose User Profile --</option>
                              {wooCustomers.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div>
                          <input 
                            type="text" 
                            placeholder="Full Customer Name" 
                            required 
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-250 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                          />
                        </div>

                        <div>
                          <input 
                            type="email" 
                            placeholder="Email Address" 
                            required 
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-250 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                          />
                        </div>

                        <div>
                          <textarea 
                            placeholder="Complete Delivery Address in India" 
                            required 
                            rows={2}
                            value={shippingAddress}
                            onChange={(e) => setShippingAddress(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-250 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 resize-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 font-mono">Simulated Settlement Option</label>
                          <select 
                            value={paymentMethod} 
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full bg-slate-50 border border-gray-250 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-mono font-semibold"
                          >
                            <option value="UPI / QR Scan">UPI / PhonePe / GPay Scan</option>
                            <option value="NetBanking Secure">Secure Indian NetBanking</option>
                            <option value="Cash On Delivery">Cash on Delivery (COD)</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-emerald-800 hover:bg-emerald-950 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm tracking-wide shadow-xs transition-colors flex items-center justify-center gap-1.5"
                        >
                          Confirm & Book Order (₹{cartTotal})
                        </button>
                      </form>
                    </div>
                  )}

                </div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* OVERLAY DRAWER: ORDER SUCCESS SUCCESS SCREEN */}
      <AnimatePresence>
        {orderSuccessMessage && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl p-6 text-center space-y-6 border border-emerald-100"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto border border-emerald-300">
                <Check className="w-8 h-8 font-black" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Order Booking Confirmed!</h3>
                <p className="text-sm text-gray-500">
                  Congratulations <strong>{orderSuccessMessage.customerName}</strong>, your simulated order has been registered instantly inside eMall India companion registers.
                </p>
              </div>

              <div className="bg-slate-50 border border-gray-150 rounded-xl p-4 text-xs space-y-2 font-mono">
                <div className="flex justify-between text-gray-500">
                  <span>ORDER NUMBER:</span>
                  <span className="font-bold text-slate-900">{orderSuccessMessage.id}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>TOTAL AMOUNT:</span>
                  <span className="font-bold text-emerald-800">₹{orderSuccessMessage.finalAmount}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>DELIVERY LOC:</span>
                  <span className="font-bold text-slate-900 truncate max-w-[150px]">{orderSuccessMessage.shippingAddress}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="bg-emerald-50 text-emerald-900 border border-emerald-250 p-3 rounded-lg text-xs leading-normal flex items-start gap-2 text-left">
                  <Truck className="w-4 h-4 text-emerald-800 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong>Dynamic Tracker Is Active:</strong> Live tracking timeline is primed for your order! Open the "Placed Orders" tab to watch its status transition dynamically.
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={() => {
                    setOrderSuccessMessage(null);
                    setActiveTab('orders');
                    setIsCartOpen(false);
                  }}
                  className="flex-1 bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  Track Placed Order
                </button>
                <button
                  onClick={() => {
                    setOrderSuccessMessage(null);
                    setIsCartOpen(false);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-gray-800 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors"
                >
                  Browse Store
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
