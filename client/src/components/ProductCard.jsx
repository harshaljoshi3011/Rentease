import React, { useState } from 'react';
import { Star, ShieldCheck, Plus, Check } from 'lucide-react';

// Longer tenures unlock automatic monthly rent discounts
export function calculateDiscountedRent(baseRent, tenureMonths) {
  if (tenureMonths === 12) return Math.round(baseRent * 0.85);
  if (tenureMonths === 6) return Math.round(baseRent * 0.93);
  return baseRent;
}

export default function ProductCard({ product, onAddToCart, onInspect }) {
  const [selectedTenure, setSelectedTenure] = useState(
    product.tenure_options.includes(6) ? 6 : product.tenure_options[0]
  );
  const [justAdded, setJustAdded] = useState(false);

  const effectiveRent = calculateDiscountedRent(product.monthly_rent, selectedTenure);

  const handleAdd = () => {
    onAddToCart(product, selectedTenure);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="product-card">
      <div className="card-image-wrap" onClick={() => onInspect(product)}>
        <img src={product.image_url} alt={product.name} loading="lazy" />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <span className="rating-pill">
          <Star size={13} fill="#f59e0b" color="#f59e0b" />
          {product.rating}
        </span>
      </div>

      <div className="card-body">
        <div className="card-meta">
          <span className="sub-cat">{product.sub_category}</span>
          <span className="deposit-tag">
            <ShieldCheck size={13} /> ₹{product.deposit} refundable deposit
          </span>
        </div>

        <h3 className="card-title" onClick={() => onInspect(product)}>
          {product.name}
        </h3>

        <div className="spec-chips">
          {product.specs.slice(0, 2).map((spec, i) => (
            <span key={i} className="spec-chip">
              {spec}
            </span>
          ))}
        </div>

        <div className="tenure-selector">
          <span className="tenure-label">Tenure:</span>
          <div className="tenure-pills">
            {product.tenure_options.map((months) => (
              <button
                key={months}
                type="button"
                className={`tenure-pill ${selectedTenure === months ? 'active' : ''}`}
                onClick={() => setSelectedTenure(months)}
              >
                {months}m
              </button>
            ))}
          </div>
        </div>

        <div className="card-footer">
          <div className="price-box">
            <div className="rent-amount">
              ₹{effectiveRent}
              <span>/mo</span>
            </div>
            {effectiveRent < product.monthly_rent && (
              <div className="base-strike">₹{product.monthly_rent}/mo</div>
            )}
          </div>

          <button
            type="button"
            className={`add-btn ${justAdded ? 'added' : ''}`}
            onClick={handleAdd}
          >
            {justAdded ? (
              <>
                <Check size={16} /> Added
              </>
            ) : (
              <>
                <Plus size={16} /> Rent Now
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
