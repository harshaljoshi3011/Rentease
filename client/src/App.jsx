import React, { useEffect, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Truck,
  RefreshCw,
  Wrench,
  Sparkles,
  X,
  CheckCircle
} from 'lucide-react';
import Navbar from './components/Navbar';
import ProductCard, { calculateDiscountedRent } from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';
import { LOCAL_PRODUCTS } from './data/fallbackProducts';
import { supabase } from './supabaseClient';

function getSessionId() {
  let id = localStorage.getItem('rentease_session');
  if (!id) {
    id = 'sess_' + Math.random().toString(36).substring(2, 11);
    localStorage.setItem('rentease_session', id);
  }
  return id;
}

export default function App() {
  const sessionId = useMemo(() => getSessionId(), []);
  const [products, setProducts] = useState(LOCAL_PRODUCTS);
  const [cartItems, setCartItems] = useState([]);
  const [dbStatus, setDbStatus] = useState('api-ready');

  // Auth State
  const [user, setUser] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Filter & Sort States
  const [selectedCity, setSelectedCity] = useState('Pune');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSubCategory, setActiveSubCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxRent, setMaxRent] = useState(3500);
  const [sortBy, setSortBy] = useState('featured');

  // UI Modals/Drawers
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2800);
  };

  // Monitor Supabase Auth Session
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    showToast('Logged out successfully');
  };

  // Load initial inventory, health status, and cart from Express API
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data?.database) setDbStatus(data.database);
      })
      .catch(() => {});

    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products);
        }
      })
      .catch(() => setProducts(LOCAL_PRODUCTS));

    fetch(`/api/cart?sessionId=${sessionId}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.items)) setCartItems(data.items);
      })
      .catch(() => {});
  }, [sessionId]);

  // Derived Sub-categories based on selected top category
  const subCategories = useMemo(() => {
    const scoped =
      activeCategory === 'All'
        ? products
        : products.filter((p) => p.category === activeCategory);
    return ['All', ...new Set(scoped.map((p) => p.sub_category))];
  }, [products, activeCategory]);

  // Dynamic Storefront Filtering & Sorting
  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeCategory !== 'All') {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (activeSubCategory !== 'All') {
      list = list.filter((p) => p.sub_category === activeSubCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sub_category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    list = list.filter((p) => p.monthly_rent <= maxRent);

    if (sortBy === 'price_asc') list.sort((a, b) => a.monthly_rent - b.monthly_rent);
    if (sortBy === 'price_desc') list.sort((a, b) => b.monthly_rent - a.monthly_rent);
    if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);

    return list;
  }, [products, activeCategory, activeSubCategory, searchQuery, maxRent, sortBy]);

  // Cart Workflows
  const handleAddToCart = async (product, tenureMonths = 6) => {
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          productId: product.id,
          tenureMonths,
          quantity: 1
        })
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items);
        showToast(`${product.name} (${tenureMonths}m) added to cart`);
        return;
      }
    } catch (_) {}

    setCartItems((prev) => {
      const existing = prev.find(
        (i) => i.product_id === product.id && i.tenure_months === tenureMonths
      );
      if (existing) {
        return prev.map((i) =>
          i.id === existing.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: Date.now(),
          product_id: product.id,
          tenure_months: tenureMonths,
          quantity: 1,
          name: product.name,
          category: product.category,
          monthly_rent: product.monthly_rent,
          deposit: product.deposit,
          image_url: product.image_url
        }
      ];
    });
    showToast(`${product.name} (${tenureMonths}m) added to cart`);
  };

  const handleUpdateQuantity = async (itemId, newQty) => {
    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: newQty, sessionId })
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items);
        return;
      }
    } catch (_) {}

    setCartItems((prev) =>
      newQty <= 0
        ? prev.filter((i) => i.id !== itemId)
        : prev.map((i) => (i.id === itemId ? { ...i, quantity: newQty } : i))
    );
  };

  const handleUpdateTenure = async (itemId, tenureMonths) => {
    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenureMonths, sessionId })
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items);
        return;
      }
    } catch (_) {}

    setCartItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, tenure_months: tenureMonths } : i))
    );
  };

  const handleRemoveItem = async (itemId) => {
    try {
      const res = await fetch(`/api/cart/${itemId}?sessionId=${sessionId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items);
        return;
      }
    } catch (_) {}

    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  // Save order to Express API & Supabase PostgreSQL (if configured & logged in)
  const handleCheckout = async (orderPayload) => {
    let confirmedOrder = null;

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          ...orderPayload,
          items: cartItems
        })
      });
      if (res.ok) {
        const data = await res.json();
        confirmedOrder = data.order;
      }
    } catch (_) {}

    if (!confirmedOrder) {
      confirmedOrder = {
        orderCode: 'RE-' + Math.floor(100000 + Math.random() * 900000),
        customerName: orderPayload.customerName,
        city: orderPayload.city,
        totalMonthlyRent: orderPayload.totalMonthlyRent,
        totalDeposit: orderPayload.totalDeposit
      };
    }

    if (supabase && user?.id && user.id !== 'demo-user') {
      try {
        await supabase.from('rental_orders').insert([
          {
            order_code: confirmedOrder.orderCode,
            user_id: user.id,
            customer_name: orderPayload.customerName,
            customer_email: orderPayload.customerEmail || user.email,
            customer_phone: orderPayload.customerPhone,
            delivery_address: orderPayload.deliveryAddress,
            city: orderPayload.city,
            total_monthly_rent: orderPayload.totalMonthlyRent,
            total_deposit: orderPayload.totalDeposit,
            items: cartItems
          }
        ]);
      } catch (_) {}
    }

    setCartItems([]);
    return confirmedOrder;
  };

  const totalCartUnits = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app-shell">
      <Navbar
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        cartCount={totalCartUnits}
        onOpenCart={() => setIsCartOpen(true)}
        dbStatus={dbStatus}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      {/* Hero Banner */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="hero-pill">
              <Sparkles size={14} /> Flexible 3, 6 &amp; 12-Month Plans in {selectedCity}
            </span>
            <h1>
              Make yourself at home. <span>Skip the big spend.</span>
            </h1>
            <p>
              Thoughtfully chosen furniture and everyday essentials, delivered to your
              door. Keep what you love, change what you need, and make your space yours.
            </p>
            <div className="hero-cta-row">
              <a href="#catalog" className="hero-primary-btn">
                Browse Catalog
              </a>
              <button
                className="hero-secondary-btn"
                onClick={() => {
                  setActiveCategory('Packages');
                  setActiveSubCategory('All');
                  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Explore 1BHK Combos (Save 25%)
              </button>
            </div>
          </div>

          <div className="hero-perks-card">
            <div className="perk-item">
              <Truck size={22} />
              <div>
                <strong>48-Hour Express Delivery</strong>
                <span>Free doorstep setup &amp; assembly</span>
              </div>
            </div>
            <div className="perk-item">
              <RefreshCw size={22} />
              <div>
                <strong>Easy Upgrade or Return</strong>
                <span>Swap items anytime as your needs change</span>
              </div>
            </div>
            <div className="perk-item">
              <Wrench size={22} />
              <div>
                <strong>100% Free Maintenance</strong>
                <span>Instant repair or replacement warranty</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog & Filter Controls */}
      <main id="catalog" className="container catalog-section">
        <div className="catalog-intro">
          <div>
            <span className="section-eyebrow">THE RENT EASE EDIT</span>
            <h2>Good living, on your terms.</h2>
            <p>Find the pieces that make a place feel like home.</p>
          </div>
          <div className="catalog-note">
            <Sparkles size={17} />
            <span>Flexible plans. Thoughtful living.</span>
          </div>
        </div>

        <div className="category-tabs">
          {['All', 'Furniture', 'Appliances', 'Packages'].map((cat) => (
            <button
              key={cat}
              className={`cat-tab ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => {
                setActiveCategory(cat);
                setActiveSubCategory('All');
              }}
            >
              {cat === 'All' ? 'All Rentals' : cat}
            </button>
          ))}
        </div>

        <div className="filter-toolbar">
          <div className="subcat-pills">
            {subCategories.map((sub) => (
              <button
                key={sub}
                className={`subcat-pill ${activeSubCategory === sub ? 'active' : ''}`}
                onClick={() => setActiveSubCategory(sub)}
              >
                {sub}
              </button>
            ))}
          </div>

          <div className="filter-controls">
            <div className="budget-filter">
              <SlidersHorizontal size={15} />
              <label htmlFor="rentRange">
                Max Rent: <strong>₹{maxRent}/mo</strong>
              </label>
              <input
                id="rentRange"
                type="range"
                min="800"
                max="3500"
                step="100"
                value={maxRent}
                onChange={(e) => setMaxRent(Number(e.target.value))}
              />
            </div>

            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Rent: Low to High</option>
              <option value="price_desc">Rent: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        <div className="results-bar">
          <span>
            Showing <strong>{filteredProducts.length}</strong> rental items in{' '}
            <strong>{selectedCity}</strong>
          </span>
          {(activeCategory !== 'All' ||
            activeSubCategory !== 'All' ||
            searchQuery ||
            maxRent < 3500) && (
            <button
              className="reset-filters-btn"
              onClick={() => {
                setActiveCategory('All');
                setActiveSubCategory('All');
                setSearchQuery('');
                setMaxRent(3500);
                setSortBy('featured');
              }}
            >
              Reset All Filters
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="empty-results">
            <h3>No matching furniture or appliances found</h3>
            <p>Try increasing your monthly budget slider or clearing your search query.</p>
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                onInspect={setInspectedProduct}
              />
            ))}
          </div>
        )}
      </main>

      {/* Product Detail Quick Modal */}
      {inspectedProduct && (
        <div className="modal-backdrop" onClick={() => setInspectedProduct(null)}>
          <div className="product-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setInspectedProduct(null)}
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
            <img src={inspectedProduct.image_url} alt={inspectedProduct.name} />
            <div className="modal-details">
              <span className="sub-cat">
                {inspectedProduct.category} · {inspectedProduct.sub_category}
              </span>
              <h2>{inspectedProduct.name}</h2>
              <p>{inspectedProduct.description}</p>
              <ul className="modal-specs">
                {inspectedProduct.specs.map((s, idx) => (
                  <li key={idx}>
                    <CheckCircle size={15} /> {s}
                  </li>
                ))}
              </ul>
              <div className="modal-pricing">
                <div>
                  <span className="modal-price">
                    ₹{calculateDiscountedRent(inspectedProduct.monthly_rent, 6)}/mo
                  </span>
                  <small> (6-month plan · ₹{inspectedProduct.deposit} deposit)</small>
                </div>
                <button
                  className="add-btn"
                  onClick={() => {
                    handleAddToCart(inspectedProduct, 6);
                    setInspectedProduct(null);
                  }}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supabase Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          showToast(
            `Welcome, ${loggedInUser.user_metadata?.full_name || loggedInUser.email}!`
          );
        }}
      />

      {/* Cart & Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onUpdateTenure={handleUpdateTenure}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleCheckout}
        selectedCity={selectedCity}
      />

      {/* Toast Notification */}
      {toastMessage && <div className="toast-banner">{toastMessage}</div>}

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <strong>RentEase</strong> — Furniture &amp; Appliance Rental Platform
          </div>
          <div>Built with React.js · Node.js · Express.js · Supabase · MySQL · CSS3</div>
          <div className="creator-credit">CREATED BY HARSHAL JOSHI</div>
        </div>
      </footer>
    </div>
  );
}
