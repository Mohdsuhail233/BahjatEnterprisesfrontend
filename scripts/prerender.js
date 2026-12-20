import { canonicalUrl, productSeo, categorySeo } from '../src/catalogSeo.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');
const templatePath = path.resolve(distDir, 'index.html');
const serverEntryPath = path.resolve(distDir, 'server/entry-server.js');

function xmlEscape(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function prerender() {
  if (!fs.existsSync(templatePath)) {
    console.error('Template not found at', templatePath);
    process.exit(1);
  }

  const template = fs.readFileSync(templatePath, 'utf-8');
  const { render } = await import(pathToFileURL(serverEntryPath).href);
  const dataModule = await import(pathToFileURL(path.resolve(rootDir, 'src/data.js')).href);
  const { CATEGORIES, FEATURED_PRODUCTS } = dataModule;

  // Build core route list
  const routes = [
    {
      url: '/',
      title: 'Bahjat Enterprises | Industrial & Electrical Supplies',
      description: 'Bahjat Enterprises is an authorized distributor & procurement partner supplying certified electrical components, instrumentation, plumbing, safety equipment, fasteners, and precision tools.',
      keywords: 'industrial supplies, electrical components, safety equipment, instrumentation, plumbing pipes valves, fasteners, precision tools, Bahjat Enterprises',
    },
    {
      url: '/about',
      title: 'About Us | Bahjat Enterprises - Industrial Supply Specialists',
      description: 'Learn about Bahjat Enterprises, our leadership, core values, domain expertise, and global procurement network across engineering, oil & gas, and infrastructure.',
      keywords: 'about Bahjat Enterprises, industrial supply specialist, leadership, global procurement, engineering supplies, authorized distributor',
    },
    {
      url: '/categories',
      title: 'Industrial Supply Categories & Product Catalogs | Bahjat Enterprises',
      description: 'Browse all 12 core industrial supply categories from Bahjat Enterprises: electrical components, plumbing, precision tools, fasteners, safety gear, instrumentation, and construction materials.',
      keywords: 'industrial supply categories, product catalog, electrical, plumbing, instrumentation, safety gear, fasteners, tools, Bahjat Enterprises',
    },
    {
      url: '/products',
      title: 'Products & Equipment Catalog | Bahjat Enterprises',
      description: 'Explore Bahjat Enterprises full product catalog of industrial equipment, electrical items, instrumentation, tools, and pipes.',
      keywords: 'product catalog, industrial equipment, electrical items, tools, safety equipment, pipes, fasteners, Bahjat Enterprises',
    },
    {
      url: '/products-we-deal-in',
      title: 'Major Products & Brands We Deal In | Bahjat Enterprises',
      description: 'Explore major products, engineering plastics, process instrumentation, and 130+ international brands dealt in by Bahjat Enterprises across global markets.',
      keywords: 'products we deal in, brands we deal in, engineering plastics, acrylic sheet, bakelite, ptfe component, flowmeter, pressure transmitter, industrial brands, Bahjat Enterprises',
    }
  ];

  // Add 12 categories
  CATEGORIES.forEach((cat) => {
    routes.push({
      url: `/category/${cat.id}`,
      ...categorySeo(cat),
      keywords: `${cat.name}, industrial supply, certified ${cat.name}, buy ${cat.name}, Bahjat Enterprises distributor, procurement, price quote`,
    });
  });

  // Collect ALL real canonical indexable products from actual dataset (no fabricated slugs, deduplicated)
  const productMap = new Map();
  const allProducts = Object.values(FEATURED_PRODUCTS).flat();

  allProducts.forEach((product) => {
    if (!product || !product.id) return;
    const cat = CATEGORIES.find(c => c.id === product.category);
    if (!productMap.has(product.id)) {
      const cleanUrl = `/product/${product.id}`;
      const brandTag = product.brand ? `, ${product.brand}` : '';
      const catTag = cat?.name ? `, ${cat.name}` : '';
      const subCatTag = product.subCategory ? `, ${product.subCategory}` : '';
      const productKeywords = `${product.name}${brandTag}${catTag}${subCatTag}, buy ${product.name}, ${product.name} supplier, industrial supplies, price quote, Bahjat Enterprises`;

      productMap.set(product.id, {
        url: cleanUrl,
        ...productSeo(product, cat),
        keywords: productKeywords,
      });
    }
  });

  routes.push(...productMap.values());

  console.log(`Prerendering ${routes.length} static routes for Googlebot and search engines...`);

  let count = 0;
  for (const route of routes) {
    try {
      const appHtml = render(route.url === '/' ? '/' : route.url + '/');
      const canonical = canonicalUrl(route.url);
      let html = template.replace(/<title>.*?<\/title>/, () => `<title>${xmlEscape(route.title)}</title>`);
      const values = {
        description: route.description, keywords: route.keywords,
        'og:title': route.title, 'twitter:title': route.title,
        'og:description': route.description, 'twitter:description': route.description,
        'og:url': canonical, 'og:type': route.schema ? 'product' : 'website',
        'og:image': route.image, 'twitter:image': route.image,
      };
      html = html.replace(/(<meta (?:name|property)="([^"]+)" content=")[^"]*"/g,
        (tag, prefix, key) => values[key] ? prefix + xmlEscape(values[key]) + '"' : tag);
      html = html.replace(/<link rel="canonical"[^>]*>/g, '');
      const schema = route.schema
        ? `<script type="application/ld+json" id="route-schema">${JSON.stringify(route.schema).replace(/</g, '\\u003c')}</script>`
        : '';
      html = html.replace('</head>', () => `<link rel="canonical" href="${canonical}" />\n${schema}\n</head>`);
      html = html.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
      if (!appHtml || !html.includes(`<div id="root">${appHtml}`) || !html.includes(`property="og:url" content="${canonical}"`)) {
        throw new Error('Prerender template mismatch');
      }

      // Target path
      const filePath = route.url === '/'
        ? path.resolve(distDir, 'index.html')
        : path.resolve(distDir, route.url.replace(/^\//, ''), 'index.html');

      const targetDir = path.dirname(filePath);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      fs.writeFileSync(filePath, html, 'utf-8');
      count++;
    } catch (err) {
      throw new Error(`Failed to prerender ${route.url}`, { cause: err });
    }
  }

  console.log(`Successfully prerendered ${count}/${routes.length} pages to dist/!`);

  // Keep /products/ usable for old bookmarks but only list its canonical destination.
  const urls = [...new Set(routes.map(route => canonicalUrl(route.url)))];
  const indexable = routes.filter(route => route.url !== '/products');
  if (urls.length !== indexable.length) throw new Error('Duplicate canonical URL');
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map(r => `  <url>
    <loc>${xmlEscape(canonicalUrl(r.url))}</loc>
    <changefreq>${r.url === '/' ? 'daily' : r.url.startsWith('/category/') ? 'weekly' : 'monthly'}</changefreq>
    <priority>${r.url === '/' ? '1.0' : r.url.startsWith('/category/') ? '0.9' : r.url.startsWith('/product/') ? '0.8' : '0.8'}</priority>
  </url>`).join('\n')}
</urlset>
`;

  fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
  fs.writeFileSync(path.resolve(rootDir, 'public/sitemap.xml'), sitemapXml, 'utf-8');
  console.log('Generated sitemap.xml with', indexable.length, 'URLs.');

  // Clean up server build folder from dist
  const serverDir = path.resolve(distDir, 'server');
  if (fs.existsSync(serverDir)) {
    fs.rmSync(serverDir, { recursive: true, force: true });
  }
}

prerender();
