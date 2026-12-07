// Helper utilities for safely formatting product descriptions and media arrays

const ALLOWED_PRODUCT_HTML_TAGS = new Set([
  'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'blockquote',
  'code', 'pre', 'span', 'div', 'a',
]);

const BLOCKED_PRODUCT_HTML_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form',
  'input', 'button', 'textarea', 'select', 'option', 'link', 'meta',
  'base', 'noscript', 'template', 'audio', 'video', 'source', 'canvas', 'img',
]);

const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

// Check if a URL string contains ASCII control characters
const hasControlCharacters = (value) => {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
};

// Validate link URLs so only safe web or email protocols can be rendered
const getSafeLinkHref = (rawHref) => {
  if (!rawHref || typeof rawHref !== 'string') return null;
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('//') || hasControlCharacters(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, 'https://example.invalid');
    return SAFE_LINK_PROTOCOLS.has(parsed.protocol) ? trimmed : null;
  } catch {
    return null;
  }
};

// Recursively convert an inert DOM node into allowlisted descriptor objects
const convertDomNodeToSafeNodes = (node) => {
  if (!node) return [];

  if (node.nodeType === 3) {
    const text = (node.textContent || '').replace(/\u00a0/g, ' ');
    return text.length > 0 ? [{ type: 'text', text }] : [];
  }

  if (node.nodeType !== 1) {
    return [];
  }

  const tag = String(node.tagName || '').toLowerCase();
  if (!tag || BLOCKED_PRODUCT_HTML_TAGS.has(tag)) {
    return [];
  }

  const children = Array.from(node.childNodes || []).flatMap(convertDomNodeToSafeNodes);

  if (!ALLOWED_PRODUCT_HTML_TAGS.has(tag)) {
    return children;
  }

  if (tag === 'a') {
    const safeHref = getSafeLinkHref(node.getAttribute('href'));
    if (!safeHref) {
      return children;
    }
    return [
      {
        type: 'element',
        tag: 'a',
        attrs: {
          href: safeHref,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        children,
      },
    ];
  }

  return [
    {
      type: 'element',
      tag,
      attrs: {},
      children: tag === 'br' ? [] : children,
    },
  ];
};

// Check whether the parsed description tree contains any visible non-whitespace text
const hasVisibleText = (nodes = []) =>
  nodes.some((node) => {
    if (node.type === 'text') {
      return node.text.trim().length > 0;
    }
    if (node.type === 'element' && Array.isArray(node.children)) {
      return hasVisibleText(node.children);
    }
    return false;
  });

const escapeHtmlText = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const escapeHtmlAttr = (value) =>
  escapeHtmlText(value)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Serialize allowlisted nodes back into clean, escaped HTML when a string output is needed
const serializeSafeNodesToHtml = (nodes = []) =>
  nodes
    .map((node) => {
      if (node.type === 'text') {
        return escapeHtmlText(node.text);
      }
      if (node.tag === 'br') {
        return '<br />';
      }
      const attrString = Object.entries(node.attrs || {})
        .map(([key, val]) => ` ${key}="${escapeHtmlAttr(val)}"`)
        .join('');
      const innerHtml = serializeSafeNodesToHtml(node.children || []);
      return `<${node.tag}${attrString}>${innerHtml}</${node.tag}>`;
    })
    .join('');

export const extractPlainProductText = (htmlString, fallbackText = '') => {
  if (!htmlString || typeof htmlString !== 'string') return fallbackText;

  const stripped = htmlString
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ');

  if (typeof document !== 'undefined') {
    const decoder = document.createElement('textarea');
    decoder.innerHTML = stripped;
    const decoded = decoder.value.replace(/\s+/g, ' ').trim();
    return decoded || fallbackText;
  }

  return stripped
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim() || fallbackText;
};

// Parse rich-text product descriptions into a strict allowlisted node tree using an inert DOMParser
export const parseSafeProductHtmlNodes = (htmlString) => {
  if (!htmlString || typeof htmlString !== 'string') return [];

  const normalizedHtml = htmlString.replace(/&nbsp;/gi, ' ');

  if (typeof DOMParser === 'undefined') {
    const plainText = extractPlainProductText(normalizedHtml, '');
    return plainText
      ? [{ type: 'element', tag: 'p', attrs: {}, children: [{ type: 'text', text: plainText }] }]
      : [];
  }

  const parsedDoc = new DOMParser().parseFromString(normalizedHtml, 'text/html');
  const nodes = Array.from(parsedDoc.body?.childNodes || []).flatMap(convertDomNodeToSafeNodes);
  return hasVisibleText(nodes) ? nodes : [];
};

export const sanitizeProductHtml = (htmlString) => {
  const safeNodes = parseSafeProductHtmlNodes(htmlString);
  return serializeSafeNodesToHtml(safeNodes);
};

export const getProductImageList = (product) => {
  if (!product) return [];

  let urls = [];
  if (Array.isArray(product.imageUrls) && product.imageUrls.length > 0) {
    urls = [...product.imageUrls];
  } else if (typeof product.imageUrls === 'string' && product.imageUrls.trim()) {
    try {
      const parsed = JSON.parse(product.imageUrls);
      urls = Array.isArray(parsed) ? parsed : [product.imageUrls];
    } catch {
      urls = [product.imageUrls];
    }
  }

  if (product.imageUrl && !urls.includes(product.imageUrl)) {
    urls = [product.imageUrl, ...urls];
  }

  return urls.filter((url) => typeof url === 'string' && url.trim().length > 0);
};
