import { categorySeo } from '../catalogSeo.js';
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, Link, Navigate } from 'react-router-dom';
import { getCategoryById, CATEGORIES, FEATURED_PRODUCTS } from '../data';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import SEO from '../components/SEO';

const ITEMS_PER_PAGE = 20;

export default function CategoryPage() {
  const { categoryId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const productsSectionRef = useRef(null);

  const subCategoryParam = searchParams.get('sub');
  const brandParam = searchParams.get('brand');
  const priorityParam = searchParams.get('priority');
  const pageParam = parseInt(searchParams.get('page'), 10);
  const rawPage = !isNaN(pageParam) && pageParam > 0 ? pageParam : 1;
  const category = getCategoryById(categoryId);

  // Auto-scroll to products section if returning or navigating with page > 1
  useEffect(() => {
    if (rawPage > 1 && productsSectionRef.current) {
      const timer = setTimeout(() => {
        const topOffset = productsSectionRef.current.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo({ top: topOffset, behavior: 'instant' });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [categoryId]);

  if (!category) return <Navigate to="/" />;

  const allCategoryProducts = FEATURED_PRODUCTS[category.id] || [];

  const displayProducts = allCategoryProducts.filter((p) => {
    // 1. Search Bar Filter within active category
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      const pName = (p.name || '').toLowerCase();
      const pBrand = (p.brand || '').toLowerCase();
      const pSub = (p.subCategory || '').toLowerCase();
      const pMain = (p.mainCategory || '').toLowerCase();
      const pSpecs = (p.rawSpecs || '').toLowerCase();
      const tags = (p.tags || []).join(' ').toLowerCase();

      const direct = pName.includes(q) ||
        pBrand.includes(q) ||
        pSub.includes(q) ||
        pMain.includes(q) ||
        pSpecs.includes(q) ||
        tags.includes(q);

      if (!direct) {
        const words = q.split(/\s+/).filter((w) => w.length > 1);
        const fullText = `${pName} ${pBrand} ${pSub} ${pMain} ${pSpecs} ${tags}`;
        const allWordsMatch = words.every((w) => fullText.includes(w));
        if (!allWordsMatch) return false;
      }
    }

    // 2. Priority Filter (from URL if any)
    if (priorityParam) {
      if (String(p.priority) !== String(priorityParam)) return false;
    }

    // 3. Sub-Category Filter (from URL if any)
    if (subCategoryParam) {
      const sub = subCategoryParam.toLowerCase().trim();
      const pSub = (p.subCategory || '').toLowerCase();
      const pMain = (p.mainCategory || '').toLowerCase();
      const pName = (p.name || '').toLowerCase();
      const pBrand = (p.brand || '').toLowerCase();
      const pSpecs = (p.rawSpecs || '').toLowerCase();
      const tags = (p.tags || []).join(' ').toLowerCase();

      const directMatch = pSub === sub || pMain === sub || pSub.includes(sub) || sub.includes(pSub) ||
        pMain.includes(sub) || sub.includes(pMain) ||
        pName.includes(sub) || pBrand.includes(sub) || pSpecs.includes(sub) || tags.includes(sub);

      if (!directMatch) {
        const stopWords = ['and', 'the', 'for', 'with', 'type', 'hardware', 'product', 'products', 'item', 'items', 'supplies', 'tool', 'tools', 'plumbing'];
        const words = sub.replace(/[^\w\s]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length > 2 && !stopWords.includes(w));

        if (words.length > 0) {
          const fullText = `${pSub} ${pMain} ${pName} ${pBrand} ${pSpecs} ${tags}`;
          const tokenMatch = words.some((w) => {
            const stem = w.replace(/s$/, '').replace(/es$/, '');
            return fullText.includes(w) || (stem.length > 2 && fullText.includes(stem));
          });
          if (!tokenMatch) return false;
        } else {
          return false;
        }
      }
    }

    // 4. Brand Filter (from URL if any)
    if (brandParam) {
      const b = brandParam.toLowerCase().trim();
      const pBrand = (p.brand || '').toLowerCase();
      if (!pBrand.includes(b)) return false;
    }

    return true;
  });

  const clearAllFilters = () => {
    setSearchTerm('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(searchTerm.trim() || subCategoryParam || brandParam || priorityParam);

  // Pagination calculation (20 items per page)
  const totalPages = Math.ceil(displayProducts.length / ITEMS_PER_PAGE);
  const currentPage = totalPages > 0 ? Math.min(rawPage, totalPages) : 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = displayProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (page) => {
    const next = new URLSearchParams(searchParams);
    if (page === 1) {
      next.delete('page');
    } else {
      next.set('page', String(page));
    }
    setSearchParams(next);
    if (productsSectionRef.current) {
      const topOffset = productsSectionRef.current.getBoundingClientRect().top + window.pageYOffset - 90;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  };

  const seo = categorySeo(category);
  const pageTitle = subCategoryParam ? subCategoryParam + ' | ' + seo.title : seo.title;
  const pageDescription = seo.description;

  return (
    <div className="min-h-screen bg-white py-8 sm:py-12">
      <SEO
        title={pageTitle}
        description={pageDescription}
        keywords={`${category.name}, industrial supply, ${subCategoryParam || ''}, Bahjat Enterprises`}
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": pageTitle,
          "description": pageDescription,
          "breadcrumb": {
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": "https://bahjatenterprises.com/"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Categories",
                "item": "https://bahjatenterprises.com/categories/"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": category.name,
                "item": `https://bahjatenterprises.com/category/${category.id}/`
              }
            ]
          }
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-zinc-500 mb-6 flex-wrap">
          <Link to="/" className="hover:text-zinc-900 transition-colors">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/categories/" className="hover:text-zinc-900 transition-colors">Categories</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/category/${category.id}/`} className="hover:text-zinc-900 transition-colors">{category.name}</Link>
          {priorityParam && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-zinc-900 font-semibold">{priorityParam === '1' ? '1st Priority Stock' : '2nd & 3rd Priority Stock'}</span>
            </>
          )}
          {subCategoryParam && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-zinc-900 font-semibold">{subCategoryParam}</span>
            </>
          )}
        </nav>

        {/* Clean Category Title Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>{category.name}</span>
              {subCategoryParam && (
                <span className="text-base sm:text-lg font-medium text-zinc-500">
                  — {subCategoryParam}
                </span>
              )}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-1">
              {['tools', 'oil-gas-pipe-fittings'].includes(category.id) ? seo.description : category.description}
            </p>
          </div>
          <Link
            to="/categories/"
            className="hidden sm:inline-flex items-center text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            ← All Categories
          </Link>
        </div>

        {/* Category-Specific Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-2xl">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              id="category-search-input"
              name="categorySearchInput"
              aria-label={`Search within ${category.name}`}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (searchParams.get('page')) {
                  const next = new URLSearchParams(searchParams);
                  next.delete('page');
                  setSearchParams(next);
                }
              }}
              placeholder={`Search products or specs in ${category.name}...`}
              className="w-full pl-11 pr-10 py-3.5 bg-zinc-50 border border-zinc-200/90 rounded-2xl text-sm sm:text-base text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 focus:bg-white transition-all shadow-xs"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  if (searchParams.get('page')) {
                    const next = new URLSearchParams(searchParams);
                    next.delete('page');
                    setSearchParams(next);
                  }
                }}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                title="Clear search"
                aria-label="Clear search"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Active Filter Badges */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 mt-3 flex-wrap text-xs">
              <span className="text-zinc-500 font-medium">Active:</span>
              {searchTerm.trim() && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-800 border border-zinc-200 font-medium">
                  Search: "{searchTerm}"
                  <button onClick={() => {
                    setSearchTerm('');
                    if (searchParams.get('page')) {
                      const next = new URLSearchParams(searchParams);
                      next.delete('page');
                      setSearchParams(next);
                    }
                  }} className="hover:text-rose-600 font-bold cursor-pointer">✕</button>
                </span>
              )}
              {subCategoryParam && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-800 border border-zinc-200 font-medium">
                  Category: {subCategoryParam}
                  <button onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('sub');
                    next.delete('page');
                    setSearchParams(next);
                  }} className="hover:text-rose-600 font-bold cursor-pointer">✕</button>
                </span>
              )}
              {priorityParam && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-medium">
                  {priorityParam === '1' ? '1st Priority Stock' : '2nd & 3rd Priority Stock'}
                  <button onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('priority');
                    next.delete('page');
                    setSearchParams(next);
                  }} className="hover:text-rose-600 font-bold cursor-pointer">✕</button>
                </span>
              )}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-rose-600 hover:text-rose-800 font-semibold underline ml-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Products Grid */}
        {displayProducts.length > 0 ? (
          <div ref={productsSectionRef} className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm mb-10 scroll-mt-24">
            <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-900">
                {subCategoryParam ? `${subCategoryParam} Products` : 'Products'}
              </h2>
              <span className="text-xs sm:text-sm font-medium text-zinc-500">
                Showing {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, displayProducts.length)} of {displayProducts.length} products
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} categoryName={category.name} />
              ))}
            </div>

            {/* Pagination Controls (20 products per page) */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              className="mt-10 pt-6 border-t border-zinc-100"
            />
          </div>
        ) : (
          <div className="bg-zinc-50 rounded-3xl p-12 text-center mb-10 border border-zinc-200">
            <p className="text-zinc-600 text-sm mb-4">No products found matching your search or filter.</p>
            <button
              onClick={clearAllFilters}
              className="px-4 py-2 bg-zinc-900 text-white rounded-full text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
            >
              View All {category.name} Products ({allCategoryProducts.length})
            </button>
          </div>
        )}

        {!hasActiveFilters && allCategoryProducts.length > ITEMS_PER_PAGE && (
          <details className="mb-8">
            <summary className="cursor-pointer font-semibold">All {category.name} products by name</summary>
            <ul className="mt-4 columns-1 sm:columns-2 lg:columns-3 text-sm">
              {[...allCategoryProducts].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0).map(item => (
                <li key={item.id} className="break-inside-avoid py-1">
                  <Link className="hover:underline" to={`/product/${item.id}/`}>{item.name}</Link>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Other Categories Quick Navigation */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-zinc-200/90 shadow-sm mt-10">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
                Explore Other Categories
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
                Browse certified industrial, electrical, and construction catalogs
              </p>
            </div>
            <Link
              to="/categories/"
              className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 group"
            >
              <span>View All Categories</span>
              <span className="transform group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {CATEGORIES.filter((c) => c.id !== categoryId).map((c) => {
              const productCount = (FEATURED_PRODUCTS[c.id] || []).length;
              return (
                <Link
                  key={c.id}
                  to={`/category/${c.id}/`}
                  className="p-3 sm:p-3.5 rounded-2xl bg-zinc-50/80 hover:bg-white border border-zinc-200/80 hover:border-zinc-300 hover:shadow-md transition-all duration-200 flex items-center gap-3 group"
                >
                  {/* Category Image Thumbnail */}
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-white border border-zinc-200 flex-shrink-0 flex items-center justify-center p-1 group-hover:scale-105 transition-transform">
                    {c.image ? (
                      <img
                        src={c.image}
                        alt={`${c.name} Category Catalog - Bahjat Enterprises`}
                        className="w-full h-full object-cover rounded-lg"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className="text-2xl">{c.icon}</span>
                    )}
                  </div>

                  {/* Title & Product Count */}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs sm:text-sm font-bold text-zinc-800 group-hover:text-blue-600 transition-colors leading-snug line-clamp-1">
                      {c.name}
                    </h3>
                    {productCount > 0 && (
                      <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                        {productCount}+ Products
                      </p>
                    )}
                  </div>

                  <span className="text-zinc-300 group-hover:text-zinc-700 transform group-hover:translate-x-0.5 transition-all text-xs hidden sm:inline">
                    →
                  </span>
                </Link>
              );
            })}

            {/* 12th card: View Full Catalog to balance the 4-column grid with zero empty spots */}
            <Link
              to="/categories/"
              className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 text-white border border-zinc-800 hover:shadow-lg transition-all duration-200 flex items-center gap-3 group"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/10 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform">
                📦
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-bold text-white leading-snug group-hover:text-blue-300 transition-colors">
                  All 12 Categories
                </h3>
                <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                  Full Catalog Index →
                </p>
              </div>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
