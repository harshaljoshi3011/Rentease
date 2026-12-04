import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, CheckCircle2, Truck, Shield } from 'lucide-react';
import { calculateDiscountedRent } from './ProductCard';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onUpdateTenure,
  onRemoveItem,
  onCheckout,
  selectedCity
}) {
  const [step, setStep] = useState('cart'); // 'cart' | 'checkout' | 'confirmed'
  const [formData, setFormData] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    deliveryAddress: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  if (!isOpen) return null;

  const totalMonthlyRent = cartItems.reduce((sum, item) => {
    const unitRent = calculateDiscountedRent(item.monthly_rent, item.tenure_months);
    return sum + unitRent * item.quantity;
  }, 0);

  const totalDeposit = cartItems.reduce(
    (sum, item) => sum + item.deposit * item.quantity,
    0
  );

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const order = await onCheckout({
      ...formData,
      city: selectedCity,
      totalMonthlyRent,
      totalDeposit
    });
    setSubmitting(false);
    if (order) {
      setConfirmedOrder(order);
      setStep('confirmed');
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div className="drawer-backdrop" onClick={resetAndClose}>
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title">
            <ShoppingBag size={20} />
            <h2>
              {step === 'cart' && `Your Rental Cart (${cartItems.length})`}
              {step === 'checkout' && 'Delivery & KYC Details'}
              {step === 'confirmed' && 'Subscription Confirmed'}
            </h2>
          </div>
          <button className="close-btn" onClick={resetAndClose} aria-label="Close Cart">
            <X size={20} />
          </button>
        </div>

        {step === 'confirmed' && confirmedOrder ? (
          <div className="order-success">
            <CheckCircle2 size={56} className="success-icon" />
            <h3>Thank you, {confirmedOrder.customerName}!</h3>
            <p className="order-id">Order ID: {confirmedOrder.orderCode}</p>
            <p className="order-sub">
              Your furniture &amp; appliances will be delivered and installed in{' '}
              <strong>{confirmedOrder.city}</strong> within <strong>48 hours</strong>.
            </p>
            <div className="summary-card">
              <div className="summary-row">
                <span>Monthly Rental Plan</span>
                <strong>₹{confirmedOrder.totalMonthlyRent}/mo</strong>
              </div>
              <div className="summary-row">
                <span>Refundable Security Deposit</span>
                <strong>₹{confirmedOrder.totalDeposit}</strong>
              </div>
            </div>
            <button className="primary-full-btn" onClick={resetAndClose}>
              Continue Browsing
            </button>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="empty-cart">
            <ShoppingBag size={48} />
            <h3>Your rental cart is empty</h3>
            <p>Browse sofas, beds, refrigerators, washing machines, and smart home combos.</p>
            <button className="primary-full-btn" onClick={resetAndClose}>
              Explore Catalog
            </button>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="drawer-body">
              {cartItems.map((item) => {
                const effectiveRent = calculateDiscountedRent(
                  item.monthly_rent,
                  item.tenure_months
                );
                return (
                  <div key={item.id} className="cart-item">
                    <img src={item.image_url} alt={item.name} />
                    <div className="cart-item-info">
                      <h4>{item.name}</h4>
                      <div className="cart-item-controls">
                        <label>
                          Plan:
                          <select
                            value={item.tenure_months}
                            onChange={(e) =>
                              onUpdateTenure(item.id, Number(e.target.value))
                            }
                          >
                            <option value={3}>3 Months</option>
                            <option value={6}>6 Months (7% off)</option>
                            <option value={12}>12 Months (15% off)</option>
                          </select>
                        </label>

                        <div className="qty-stepper">
                          <button
                            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-pricing">
                        <span>
                          <strong>₹{effectiveRent * item.quantity}/mo</strong> · Deposit ₹
                          {item.deposit * item.quantity}
                        </span>
                        <button
                          className="remove-item-btn"
                          onClick={() => onRemoveItem(item.id)}
                          title="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="drawer-footer">
              <div className="perk-strip">
                <span>
                  <Truck size={14} /> Free 48h Delivery &amp; Setup
                </span>
                <span>
                  <Shield size={14} /> Zero Maintenance Cost
                </span>
              </div>

              <div className="summary-row">
                <span>Total Monthly Rent</span>
                <strong>₹{totalMonthlyRent}/mo</strong>
              </div>
              <div className="summary-row">
                <span>Refundable Deposit (Payable Now)</span>
                <strong>₹{totalDeposit}</strong>
              </div>

              <button
                className="primary-full-btn"
                onClick={() => setStep('checkout')}
              >
                Proceed to Rental Checkout →
              </button>
            </div>
          </>
        ) : (
          <form className="checkout-form" onSubmit={handleOrderSubmit}>
            <div className="drawer-body">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Harshal Joshi"
                  value={formData.customerName}
                  onChange={(e) =>
                    setFormData({ ...formData, customerName: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={formData.customerPhone}
                  onChange={(e) =>
                    setFormData({ ...formData, customerPhone: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="harshal@example.com"
                  value={formData.customerEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, customerEmail: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Delivery Address ({selectedCity}) *</label>
                <textarea
                  rows="3"
                  required
                  placeholder="Flat / Society Name, Landmark, Area, PIN Code"
                  value={formData.deliveryAddress}
                  onChange={(e) =>
                    setFormData({ ...formData, deliveryAddress: e.target.value })
                  }
                />
              </div>

              <div className="summary-card">
                <div className="summary-row">
                  <span>Monthly Rent (Starts after delivery)</span>
                  <strong>₹{totalMonthlyRent}/mo</strong>
                </div>
                <div className="summary-row">
                  <span>100% Refundable Deposit</span>
                  <strong>₹{totalDeposit}</strong>
                </div>
              </div>
            </div>

            <div className="drawer-footer checkout-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setStep('cart')}
              >
                ← Back
              </button>
              <button
                type="submit"
                className="primary-full-btn"
                disabled={submitting}
              >
                {submitting ? 'Confirming...' : `Confirm Order (₹${totalDeposit})`}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
