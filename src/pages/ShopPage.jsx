import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw, PackageSearch } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES, getCategoryBySlug } from '../data/categories';
import ProductCard from '../components/ProductCard';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

const MAX_PRICE_CEIL = 4000;

export default function ShopPage() {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'featured';
  const initialNewOnly = searchParams.get('filter') === 'new';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE_CEIL);
  const [sortBy, setSortBy] = useState(initialSort);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyNewArrivals, setOnlyNewArrivals] = useState(initialNewOnly);

  // Sync whenever URL query parameters change via Navbar or Footer links
  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchQuery(searchParams.get('search') || '');
    setSortBy(searchParams.get('sort') || 'featured');
    setOnlyNewArrivals(searchParams.get('filter') === 'new');
  }, [searchParams]);

  const activeCategoryObj =
    selectedCategory !== 'all' ? getCategoryBySlug(selectedCategory) : null;

  const updateCategoryParam = (slug) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setMaxPrice(MAX_PRICE_CEIL);
    setSortBy('featured');
    setOnlyInStock(false);
    setOnlyNewArrivals(false);
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = products.filter((product) => {
      if (selectedCategory !== 'all' && product.category !== selectedCategory) {
        return false;
      }
      if (onlyInStock && product.stock <= 0) return false;
      if (onlyNewArrivals && !product.isNewArrival) return false;

      const effectivePrice = product.discountPrice ?? product.price;
      if (effectivePrice > maxPrice) return false;

      if (q) {
        const haystack = `${product.name} ${product.description} ${product.categoryLabel} ${product.sku}`.toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });

    const sorted = [...matches];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
        break;
      case 'price-desc':
        sorted.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
        break;
      case 'popular':
        sorted.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      default:
        sorted.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    }
    return sorted;
  }, [products, selectedCategory, searchQuery, maxPrice, sortBy, onlyInStock, onlyNewArrivals]);

  const countForCat = (slug) =>
    slug === 'all'
      ? products.length
      : products.filter((p) => p.category === slug).length;

  return (
    <div>
      <section className="page-header">
        <div className="container">
          <Breadcrumb
            items={[
              { label: 'Shop', to: '/shop' },
              ...(activeCategoryObj ? [{ label: activeCategoryObj.name }] : []),
            ]}
          />
          <h1>{activeCategoryObj ? activeCategoryObj.name : 'Shop All Dog Products'}</h1>
          <p>
            {activeCategoryObj
              ? activeCategoryObj.description
              : 'Explore nutritious food, durable toys, yummy treats, stylish accessories, spa grooming care, and cloud-soft beds.'}
          </p>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 64 }}>
        <div className="shop-layout">
          {/* Sidebar Filters */}
          <aside className="filter-sidebar" aria-label="Product filters">
            <div className="flex-between mb-2">
              <span className="flex-gap" style={{ fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                <SlidersHorizontal size={17} /> Filters
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetFilters}
              >
                <RotateCcw size={14} /> Reset
              </button>
            </div>

            <div className="filter-group">
              <div className="filter-title">Categories</div>
              <button
                type="button"
                className={`filter-option${selectedCategory === 'all' ? ' active' : ''}`}
                onClick={() => updateCategoryParam('all')}
              >
                <span>All Products</span>
                <span className="text-muted">{countForCat('all')}</span>
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`filter-option${selectedCategory === cat.slug ? ' active' : ''}`}
                  onClick={() => updateCategoryParam(cat.slug)}
                >
                  <span>{cat.name}</span>
                  <span className="text-muted">{countForCat(cat.slug)}</span>
                </button>
              ))}
            </div>

            <div className="filter-group">
              <div className="flex-between mb-1">
                <span className="filter-title" style={{ marginBottom: 0 }}>Max Price</span>
                <span style={{ fontWeight: 700, color: 'var(--coral-ink)' }}>
                  ₹{maxPrice.toLocaleString('en-IN')}
                </span>
              </div>
              <input
                type="range"
                min={300}
                max={MAX_PRICE_CEIL}
                step={100}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--coral)', cursor: 'pointer' }}
                aria-label="Maximum price filter"
              />
              <div className="flex-between text-muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>
                <span>₹300</span>
                <span>₹4,000+</span>
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-title">Availability &amp; Tags</div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 10, fontSize: '0.9rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: 'var(--mint)' }}
                />
                In stock only
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={onlyNewArrivals}
                  onChange={(e) => setOnlyNewArrivals(e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: 'var(--mint)' }}
                />
                New arrivals only
              </label>
            </div>
          </aside>

          {/* Main Product Results */}
          <div>
            <div className="shop-toolbar">
              <div className="input-with-icon" style={{ flex: '1 1 240px', maxWidth: 360 }}>
                <input
                  type="search"
                  className="form-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search within results..."
                  aria-label="Filter products by keyword"
                  style={{ paddingTop: 9, paddingBottom: 9 }}
                />
                <span className="input-icon-btn" style={{ pointerEvents: 'none' }}>
                  <Search size={17} />
                </span>
              </div>

              <div className="flex-gap">
                <span className="text-muted" style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                  Showing <strong style={{ color: 'var(--ink)' }}>{filteredProducts.length}</strong>{' '}
                  {filteredProducts.length === 1 ? 'product' : 'products'}
                </span>
                <select
                  className="form-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                  style={{ width: 'auto', padding: '9px 14px', fontWeight: 600 }}
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="popular">Sort: Popularity</option>
                  <option value="rating">Sort: Top Rated</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="No furry finds match those filters"
                description="Try clearing your search keyword, picking another category, or raising the maximum price slider."
                action={
                  <button type="button" className="btn btn-primary" onClick={resetFilters}>
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <div className="products-grid three-col">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
