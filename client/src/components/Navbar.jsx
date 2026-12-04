import React from 'react';
import { ShoppingBag, Search, MapPin, Sparkles, UserCheck, LogOut } from 'lucide-react';

export default function Navbar({
  selectedCity,
  setSelectedCity,
  searchQuery,
  setSearchQuery,
  cartCount,
  onOpenCart,
  dbStatus,
  user,
  onOpenAuth,
  onLogout
}) {
  const cities = ['Pune', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Delhi NCR'];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand-group">
          <div className="brand-logo">
            <Sparkles size={20} />
          </div>
          <div>
            <span className="brand-name">RentEase</span>
            <span className="brand-tag">Furniture &amp; Appliances</span>
          </div>
        </div>

        <div className="city-selector">
          <MapPin size={16} className="accent-icon" />
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            aria-label="Select Delivery City"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search sofas, beds, washing machines, ACs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="clear-search" onClick={() => setSearchQuery('')}>
              ×
            </button>
          )}
        </div>

        <div className="nav-actions">
          <span className="db-pill" title="Backend & Database Status">
            <span className="dot" />
            {dbStatus === 'mysql-connected' ? 'MySQL Live' : 'Supabase Ready'}
          </span>

          {user ? (
            <div className="user-chip">
              <UserCheck size={15} className="accent-icon" />
              <span>{user.user_metadata?.full_name || user.email?.split('@')[0]}</span>
              <button className="logout-btn" onClick={onLogout} title="Logout">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button className="login-nav-btn" onClick={onOpenAuth}>
              Login / Sign Up
            </button>
          )}

          <button className="cart-btn" onClick={onOpenCart}>
            <ShoppingBag size={18} />
            <span>Cart</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
