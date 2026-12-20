import { PRODUCTS } from './data.js';

const labelCounts = new Map();
const label = item => item.name.trim() + '|' + item.subCategory;
for (const item of PRODUCTS) {
  const key = label(item);
  labelCounts.set(key, (labelCounts.get(key) || 0) + 1);
}

const origin = 'https://bahjatenterprises.com';

export function canonicalUrl(path) {
  const clean = new URL(path, origin).pathname.replace(/\/+$/, '');
  return origin + (clean === '/products' ? '/categories' : clean) + '/';
}

const guides = {
  'oil-gas-pipe-fittings': {
    title: 'Oil & Gas Pipe Fittings, Flanges & Valves',
    description: 'Compare flanges, tees, reducers and valves for oil and gas piping. Include pipe size, material, pressure class and connection type in your quote request.',
  },
  tools: {
    title: 'Industrial Hand & Power Tools',
    description: 'Browse spanners, Torx screwdrivers, Allen keys and angle grinders. For a quote, include the drive type, size, quantity and preferred brand.',
  },
};

export function categorySeo(category) {
  const guide = guides[category.id];
  return {
    title: (guide?.title || category.name + ' | Industrial Supplies') + ' | Bahjat Enterprises',
    description: guide?.description || category.description + ' Browse specifications and request a quote from Bahjat Enterprises.',
  };
}

export function productSeo(product, category) {
  const url = canonicalUrl('/product/' + product.id);
  const group = product.subCategory || category?.name || 'Industrial supplies';
  const reference = labelCounts.get(label(product)) > 1
    ? ' (' + product.id.split('-').slice(0, 2).join('-').toUpperCase() + ')' : '';
  const name = product.id === 'tool-139-torex-screw-driver'
    ? 'Torx Screwdriver (Torex), T10 to T30' : product.name.trim() + reference;
  const details = Object.entries(product.specs || {})
    .filter(([key, value]) => value && !/^(product|brand|category|sub-category|description|sno)$/i.test(key))
    .map(([key, value]) => key + ': ' + String(value).trim())
    .find(line => line.length <= 75 && line.length + name.length + group.length < 113);
  const description = [name + ' (' + group + ').', details && details + '.', 'Request a quote from Bahjat Enterprises.'].filter(Boolean).join(' ');
  const links = [['Home', origin + '/']];
  if (category) links.push([category.name, canonicalUrl('/category/' + category.id)]);
  links.push([product.name, url]);
  // Quote-only catalogue. No public prices, ratings or verified stock feed.
  return {
    title: name + ' | ' + group + ' | Bahjat Enterprises',
    description,
    image: product.image ? new URL(product.image, origin).href : undefined,
    schema: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      '@id': url + '#breadcrumb',
      itemListElement: links.map(([label, item], index) => ({
        '@type': 'ListItem', position: index + 1, name: label, item,
      })),
    },
  };
}
