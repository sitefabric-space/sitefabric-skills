import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REGISTRY_PATH = path.resolve(__dirname, "../registries/business-categories.json");

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  "coverage",
  "reports"
]);

const PLACEHOLDER_PATTERNS = [
  /\blorem ipsum\b/i,
  /\bcoming soon\b/i,
  /\bTODO\b/,
  /\bTBD\b/,
  /\[insert\s+[^\]]+\]/i,
  /\bplaceholder\b/i
];

const PAGE_ROLE_MATCHERS = [
  { role: "home", routePatterns: [/^\/$/] },
  { role: "about", routePatterns: [/^\/about(\b|\/|-|$)/i, /^\/our-story/i, /^\/company/i, /^\/mission/i] },
  { role: "contact", routePatterns: [/^\/contact/i, /^\/get-in-touch/i] },
  { role: "individual-service-pages", routePatterns: [/^\/services\/.+/i, /^\/treatments\/.+/i, /^\/practice-areas\/.+/i, /^\/solutions\/.+/i] },
  { role: "services", routePatterns: [/^\/services?$/i, /^\/treatments?$/i, /^\/capabilities/i, /^\/practice-areas$/i, /^\/classes/i, /^\/programs/i, /^\/features/i, /^\/solutions$/i] },
  { role: "integrations", routePatterns: [/^\/integrations(\b|\/|-|$)/i] },
  { role: "changelog", routePatterns: [/^\/changelog(\b|\/|-|$)/i, /^\/releases(\b|\/|-|$)/i] },
  { role: "status", routePatterns: [/^\/status(\b|\/|-|$)/i] },
  { role: "products", routePatterns: [/^\/shop/i, /^\/products?/i, /^\/catalog/i, /^\/store/i] },
  { role: "pricing", routePatterns: [/^\/pricing/i, /^\/rates/i, /^\/fees/i, /^\/plans/i, /^\/packages/i, /^\/memberships/i] },
  { role: "booking", routePatterns: [/^\/book/i, /^\/appointments/i, /^\/reservations/i, /^\/schedule/i, /^\/free-trial/i, /^\/demo/i] },
  { role: "get-a-quote", routePatterns: [/^\/quote/i, /^\/get-a-quote/i, /^\/rfq/i, /^\/estimate/i, /^\/request-for-quote/i] },
  { role: "service-areas", routePatterns: [/^\/service-areas?/i, /^\/areas-we-serve/i, /^\/suburbs/i, /^\/coverage/i, /^\/network/i] },
  { role: "locations", routePatterns: [/^\/locations?/i, /^\/branches/i, /^\/offices/i] },
  { role: "faqs", routePatterns: [/^\/faqs?$/i, /^\/frequently-asked/i] },
  { role: "reviews", routePatterns: [/^\/reviews?/i, /^\/testimonials?/i, /^\/case-studies/i, /^\/customers/i] },
  { role: "how-it-works", routePatterns: [/^\/how-it-works/i, /^\/process/i] },
  { role: "portfolio", routePatterns: [/^\/portfolio/i, /^\/projects/i, /^\/work/i] },
  { role: "gallery", routePatterns: [/^\/gallery/i, /^\/before-and-after/i] },
  { role: "blog", routePatterns: [/^\/blog/i, /^\/articles/i, /^\/insights/i, /^\/news/i] },
  { role: "resources", routePatterns: [/^\/resources/i, /^\/docs/i, /^\/documentation/i, /^\/guides/i] },
  { role: "careers", routePatterns: [/^\/careers?/i, /^\/jobs/i] },
  { role: "support", routePatterns: [/^\/support/i, /^\/help/i, /^\/tracking/i] },
  { role: "privacy-policy", routePatterns: [/(^|\/)privacy/i] },
  { role: "terms-and-conditions", routePatterns: [/(^|\/)terms/i] },
  { role: "shipping-policy", routePatterns: [/(^|\/)shipping/i] },
  { role: "returns-and-refunds", routePatterns: [/(^|\/)returns/i, /(^|\/)refund/i] },
  { role: "security", routePatterns: [/^\/security/i, /^\/compliance/i, /^\/trust/i] },
  { role: "industries-served", routePatterns: [/^\/industries/i, /^\/sectors/i] },
  { role: "thank-you", routePatterns: [/^\/thank-you/i, /^\/thanks/i] },
  { role: "404", routePatterns: [/^\/404$/i, /^\/not-found$/i] }
];

const CANONICAL_PAGE_ALIASES = {
  "shop-catalog": "products",
  "category-pages": "products",
  "product-detail-pages": "products",
  "cart-and-checkout": "booking",
  "features-or-product": "services",
  "solutions-or-use-cases": "individual-service-pages",
  "documentation-or-help": "resources",
  "customers-or-case-studies": "reviews",
  "book-a-demo": "booking",
  "network-coverage": "service-areas",
  "pricing-and-rates": "pricing",
  "pricing-or-rates": "pricing",
  "pricing-menu": "pricing",
  "pricing-memberships": "pricing",
  "book-a-delivery": "booking",
  "booking-appointments": "booking",
  "book-consultation": "booking",
  "contact-and-booking": "contact",
  "free-trial-or-booking": "booking",
  "request-for-quote": "get-a-quote",
  "services-and-treatments": "services",
  "services-and-packages": "services",
  "services-or-inventory": "services",
  "services-or-practices": "services",
  "capabilities-and-services": "services",
  "treatments": "services",
  "individual-treatment-pages": "individual-service-pages",
  "individual-practice-area-pages": "individual-service-pages",
  "individual-course-pages": "individual-service-pages",
  "individual-tour-pages": "individual-service-pages",
  "practice-areas": "services",
  "projects-portfolio": "portfolio",
  "case-studies-portfolio": "portfolio",
  "portfolio-galleries": "portfolio",
  "portfolio-past-events": "portfolio",
  "work-projects": "portfolio",
  "mission-and-about": "about",
  "locations-and-hours": "locations"
};

export function loadBusinessRegistry() {
  return JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
}

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function walkFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, result);
    } else if (entry.isFile()) {
      result.push(full);
    }
  }
  return result;
}

function stripMarkupToText(source) {
  let body = source;
  const jsxReturn = source.match(/return\s*\(([\s\S]*)\)\s*;?\s*\}?\s*$/);
  if (jsxReturn) {
    body = jsxReturn[1];
  }
  return body
    .replace(/import\s+[^;]+;?/g, " ")
    .replace(/export\s+const\s+metadata\s*=\s*\{[\s\S]*?\};?/g, " ")
    .replace(/export\s+default\s+function\s+[A-Za-z0-9_]+\s*\([^)]*\)\s*\{/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\{[^}]{0,120}\}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(source) {
  const htmlTitle = source.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (htmlTitle) return htmlTitle[1].trim();
  const metaTitle = source.match(/title\s*:\s*["'`]([^"'`]+)["'`]/);
  if (metaTitle) return metaTitle[1].trim();
  const h1 = source.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) return h1[1].replace(/<[^>]+>/g, "").trim();
  return "";
}

function extractMetaDescription(source) {
  const htmlDesc = source.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
  if (htmlDesc) return htmlDesc[1].trim();
  const nextDesc = source.match(/description\s*:\s*["'`]([^"'`]+)["'`]/);
  if (nextDesc) return nextDesc[1].trim();
  return "";
}

function extractHeadings(source) {
  const headings = [];
  const regex = /<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(source)) !== null) {
    const text = match[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (text) headings.push({ level: Number(match[1]), text });
  }
  return headings;
}

function extractInternalLinks(source) {
  const links = new Set();
  const regex = /href\s*=\s*["'`](\/[^"'`#?]*)/gi;
  let match;
  while ((match = regex.exec(source)) !== null) {
    const normalized = match[1] === "/" ? "/" : match[1].replace(/\/+$/, "");
    links.add(normalized);
  }
  return [...links];
}

function classifyRouteRole(route) {
  for (const matcher of PAGE_ROLE_MATCHERS) {
    if (matcher.routePatterns.some((re) => re.test(route))) {
      return matcher.role;
    }
  }
  return "other";
}

function routeFromAppFile(appRoot, filePath) {
  const rel = path.relative(appRoot, filePath).replace(/\\/g, "/");
  if (/^not-found\.(jsx?|tsx?|mdx)$/.test(rel)) return "/404";
  if (!/(^|\/)page\.(jsx?|tsx?|mdx)$/.test(rel)) return null;
  const dirPart = rel.replace(/(^|\/)page\.(jsx?|tsx?|mdx)$/, "");
  const segments = dirPart
    .split("/")
    .filter((seg) => seg && !seg.startsWith("(") && !seg.startsWith("@"));
  return segments.length === 0 ? "/" : `/${segments.join("/")}`;
}

function routeFromPagesFile(pagesRoot, filePath) {
  const rel = path.relative(pagesRoot, filePath).replace(/\\/g, "/");
  if (rel.startsWith("api/") || rel.startsWith("_")) return null;
  if (!/\.(jsx?|tsx?|mdx)$/.test(rel)) return null;
  const noExt = rel.replace(/\.(jsx?|tsx?|mdx)$/, "");
  if (noExt === "index") return "/";
  if (noExt.endsWith("/index")) return `/${noExt.slice(0, -6)}`;
  return `/${noExt}`;
}

function routeFromHtmlFile(projectDir, filePath) {
  const rel = path.relative(projectDir, filePath).replace(/\\/g, "/");
  if (rel.startsWith("public/")) return null;
  const noExt = rel.replace(/\.html?$/i, "");
  if (noExt === "index") return "/";
  if (noExt.endsWith("/index")) return `/${noExt.slice(0, -6)}`;
  return `/${noExt}`;
}

function detectBusinessCategory(corpusText, registry) {
  const lower = corpusText.toLowerCase();
  let best = null;
  let bestScore = 0;

  for (const cat of registry.categories) {
    let score = 0;
    for (const kw of cat.keywords) {
      const kwLower = kw.toLowerCase();
      if (lower.includes(kwLower)) {
        score += kwLower.includes(" ") ? 3 : 2;
      }
    }
    if (lower.includes(cat.name.toLowerCase())) score += 4;
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }

  if (best && bestScore >= 2) {
    return { source: "registry", category: best, confidenceScore: bestScore };
  }

  return {
    source: "dynamic",
    category: {
      id: "general-business",
      name: "General Business",
      industryGroup: "General",
      businessModel: "General Business Website",
      essentialPages: registry.dynamicFallbackPolicy.baselineEssentialPages,
      recommendedPages: registry.dynamicFallbackPolicy.baselineRecommendedPages,
      conditionalPages: ["locations", "blog"],
      optionalPages: ["careers"],
      requiredPageSections: {},
      customerExpectations: ["Clear value proposition", "Accessible contact information", "Transparent business policies"],
      conversionRequirements: ["Clear primary call to action", "Working inquiry form or contact path"],
      trustRequirements: ["Privacy policy", "Terms and conditions", "Verifiable business identity"],
      industryContentRequirements: ["Core offering details", "Pricing or quote clarity"]
    },
    confidenceScore: 0
  };
}

function detectInPageCoverage(pages) {
  const covered = new Map();
  const patterns = {
    faqs: /\bfaq|frequently asked questions\b/i,
    reviews: /\breviews?|testimonials?|what our (clients|customers) say\b/i,
    "how-it-works": /\bhow it works|our process|step[- ]by[- ]step\b/i,
    pricing: /\bpricing|packages|plans|starting from|\$\d+/i,
    "service-areas": /\bservice areas?|areas we serve|suburbs|serving\b/i
  };

  for (const page of pages) {
    const headingAndText = `${page.headings.map((h) => h.text).join(" ")} ${page.plainText}`;
    for (const [role, regex] of Object.entries(patterns)) {
      if (!covered.has(role) && regex.test(headingAndText)) {
        covered.set(role, page.route);
      }
    }
  }
  return covered;
}

function resolveLocalImportFile(absDir, fromFile, specifier) {
  let base = null;
  if (specifier.startsWith("@/")) {
    const rel = specifier.slice(2);
    const direct = path.join(absDir, rel);
    const inSrc = path.join(absDir, "src", rel);
    base = fs.existsSync(path.dirname(direct)) ? direct : inSrc;
  } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
    base = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }

  const candidates = [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.jsx`,
    `${base}.js`,
    path.join(base, "index.tsx"),
    path.join(base, "index.ts"),
    path.join(base, "index.jsx"),
    path.join(base, "index.js")
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function collectImportedComponentSource(absDir, pageFilePath, raw) {
  const chunks = [];
  const seen = new Set();
  const importRegex = /import\s+[\s\S]*?\s+from\s+["']([^"']+)["']/g;
  let match;
  while ((match = importRegex.exec(raw)) !== null) {
    const spec = match[1];
    if (!spec.startsWith("@/") && !spec.startsWith("./") && !spec.startsWith("../")) continue;
    const resolved = resolveLocalImportFile(absDir, pageFilePath, spec);
    if (!resolved || seen.has(resolved)) continue;
    if (!/\.(tsx?|jsx?)$/i.test(resolved)) continue;
    seen.add(resolved);
    try {
      chunks.push(fs.readFileSync(resolved, "utf8"));
    } catch {
      // Ignore unreadable component files
    }
  }
  return chunks.join("\n");
}

export function discoverProject(projectDir, options = {}) {
  const reportProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
  const absDir = path.resolve(projectDir);
  if (!fs.existsSync(absDir)) {
    throw new Error(`Target project directory does not exist: ${absDir}`);
  }

  reportProgress(1, 6, "Detect target website & execution modes", path.basename(absDir));
  const registry = loadBusinessRegistry();
  const sitefabricConfig = readJsonSafe(path.join(absDir, "sitefabric.json"));
  const packageJson = readJsonSafe(path.join(absDir, "package.json"));
  const sitemapLocal = readJsonSafe(path.join(absDir, "sitemap.local.json"));

  reportProgress(2, 6, "Inventory routes, metadata & redirects", "Scanning app/, pages/, and static HTML");
  const allFiles = walkFiles(absDir);
  const pages = [];
  const seenRoutes = new Set();

  const appRoots = [path.join(absDir, "app"), path.join(absDir, "src/app")].filter((d) => fs.existsSync(d));
  const pagesRoots = [path.join(absDir, "pages"), path.join(absDir, "src/pages")].filter((d) => fs.existsSync(d));

  for (const appRoot of appRoots) {
    for (const file of walkFiles(appRoot)) {
      const route = routeFromAppFile(appRoot, file);
      if (route && !seenRoutes.has(route)) {
        seenRoutes.add(route);
        pages.push({ route, filePath: file, router: "nextjs-app" });
      }
    }
  }

  for (const pagesRoot of pagesRoots) {
    for (const file of walkFiles(pagesRoot)) {
      const route = routeFromPagesFile(pagesRoot, file);
      if (route && !seenRoutes.has(route)) {
        seenRoutes.add(route);
        pages.push({ route, filePath: file, router: "nextjs-pages" });
      }
    }
  }

  if (pages.length === 0) {
    for (const file of allFiles) {
      if (/\.html?$/i.test(file)) {
        const route = routeFromHtmlFile(absDir, file);
        if (route && !seenRoutes.has(route)) {
          seenRoutes.add(route);
          pages.push({ route, filePath: file, router: "static-html" });
        }
      }
    }
  }

  const layoutFiles = allFiles.filter((f) => /(layout|header|footer|nav)\.(jsx?|tsx?)$/i.test(path.basename(f)));
  const sharedSource = layoutFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const navLinks = new Set(extractInternalLinks(sharedSource));

  const enrichedPages = pages.map((p) => {
    const raw = fs.readFileSync(p.filePath, "utf8");
    const importedSource = collectImportedComponentSource(absDir, p.filePath, raw);
    const combinedRaw = importedSource ? `${raw}\n${importedSource}` : raw;
    const plainText = stripMarkupToText(raw);
    const combinedPlainText = importedSource ? `${plainText} ${stripMarkupToText(importedSource)}` : plainText;
    const headings = extractHeadings(raw);
    const internalLinks = extractInternalLinks(combinedRaw);
    const title = extractTitle(raw);
    const metaDescription = extractMetaDescription(raw);
    const placeholders = PLACEHOLDER_PATTERNS.filter((re) => re.test(plainText)).map((re) => re.source);
    const hasForm = /<form\b|SiteFabricForm/i.test(combinedRaw);
    const hasPhone = /(\+?\d[\d\s()-]{7,}\d|tel:)/i.test(combinedRaw);
    const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(combinedRaw);
    const hasSchemaJsonLd = /application\/ld\+json/i.test(combinedRaw);
    const hasHours = /\b(mon|monday|hours|open|24\/7|am|pm)\b/i.test(combinedPlainText);
    const hasResponseExpectation = /\b(within\s+\d+|business\s+hours|business\s+day|same\s+day|reply\s+within|respond\s+within|response\s+time)\b/i.test(combinedPlainText);
    const hasPrivacyNotice = /\bprivacy\b/i.test(combinedPlainText);
    const hasValidation = /\brequired\b|aria-invalid|error/i.test(combinedRaw);
    const hasConfirmation = /\bthank you|submitted|confirmation|we received|inquiry received\b/i.test(combinedRaw);
    const contentHash = crypto
      .createHash("sha256")
      .update(plainText.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim())
      .digest("hex")
      .slice(0, 16);

    const routeType = p.route.includes("[") ? "dynamic" : p.route === "/404" ? "utility" : "static";
    const role = classifyRouteRole(p.route);

    return {
      route: p.route,
      relativePath: path.relative(absDir, p.filePath).replace(/\\/g, "/"),
      router: p.router,
      routeType,
      role,
      title,
      metaDescription,
      headings,
      internalLinks,
      hasForm,
      hasPhone,
      hasEmail,
      hasSchemaJsonLd,
      hasHours,
      hasResponseExpectation,
      hasPrivacyNotice,
      hasValidation,
      hasConfirmation,
      placeholders,
      textLength: plainText.length,
      plainText,
      contentHash
    };
  });

  // Duplicate content detection
  const hashGroups = new Map();
  for (const page of enrichedPages) {
    if (page.textLength < 40) continue;
    const list = hashGroups.get(page.contentHash) ?? [];
    list.push(page.route);
    hashGroups.set(page.contentHash, list);
  }
  const duplicateGroups = [...hashGroups.entries()]
    .filter(([, routes]) => routes.length > 1)
    .map(([contentHash, routes]) => ({ contentHash, routes }));

  // Inbound link graph & broken links
  const allKnownRoutes = new Set(enrichedPages.map((p) => p.route));
  const inboundLinks = new Map();
  const brokenLinks = [];

  for (const link of navLinks) {
    inboundLinks.set(link, (inboundLinks.get(link) ?? 0) + 1);
    if (!allKnownRoutes.has(link) && !link.startsWith("/api")) {
      brokenLinks.push({ from: "shared-layout", to: link });
    }
  }
  for (const page of enrichedPages) {
    for (const link of page.internalLinks) {
      inboundLinks.set(link, (inboundLinks.get(link) ?? 0) + 1);
      if (!allKnownRoutes.has(link) && !link.startsWith("/api")) {
        brokenLinks.push({ from: page.route, to: link });
      }
    }
  }

  const orphanPages = enrichedPages
    .filter((p) => p.route !== "/" && p.route !== "/404" && (inboundLinks.get(p.route) ?? 0) === 0)
    .map((p) => p.route);

  const hasSitemap =
    fs.existsSync(path.join(absDir, "public/sitemap.xml")) ||
    fs.existsSync(path.join(absDir, "sitemap.xml")) ||
    allFiles.some((f) => /sitemap\.(js|ts|xml)$/i.test(path.basename(f))) ||
    Boolean(sitemapLocal?.routes?.length);

  const hasRobots =
    fs.existsSync(path.join(absDir, "public/robots.txt")) ||
    allFiles.some((f) => /robots\.(js|ts|txt)$/i.test(path.basename(f)));

  // Favicon & social link preview (Open Graph / Twitter Card) detection
  const docFiles = allFiles.filter((f) => /^(_document|_app)\.(jsx?|tsx?)$/i.test(path.basename(f)));
  const metaInspectionSource = [
    sharedSource,
    ...docFiles.map((f) => fs.readFileSync(f, "utf8")),
    ...pages.map((p) => fs.readFileSync(p.filePath, "utf8"))
  ].join("\n");

  const faviconFileMatches = allFiles
    .filter((f) => {
      const rel = path.relative(absDir, f).replace(/\\/g, "/");
      return /^(public\/)?(favicon\.(ico|svg|png)|apple-touch-icon\.png)$|^(src\/)?app\/(favicon\.ico|icon\.(ico|png|svg|jpe?g|tsx?|jsx?)|apple-icon\.(png|jpe?g|tsx?|jsx?))$/i.test(
        rel
      );
    })
    .map((f) => path.relative(absDir, f).replace(/\\/g, "/"));

  const hasFaviconTagOrMeta =
    /<link[^>]+rel=["'](?:shortcut\s+icon|icon|apple-touch-icon)["'][^>]*>/i.test(metaInspectionSource) ||
    /\bicons\s*:\s*\{[^}]*\b(icon|apple|shortcut)\b/is.test(metaInspectionSource);

  const hasFavicon = faviconFileMatches.length > 0 || hasFaviconTagOrMeta;

  const hasOgImageFile = allFiles.some((f) => {
    const rel = path.relative(absDir, f).replace(/\\/g, "/");
    return /^(src\/)?app\/(.*\/)?opengraph-image\.(png|jpe?g|webp|gif|tsx?|jsx?)$/i.test(rel);
  });
  const hasTwitterImageFile = allFiles.some((f) => {
    const rel = path.relative(absDir, f).replace(/\\/g, "/");
    return /^(src\/)?app\/(.*\/)?twitter-image\.(png|jpe?g|webp|gif|tsx?|jsx?)$/i.test(rel);
  });

  const hasOpenGraph =
    /\bopenGraph\s*:\s*\{/i.test(metaInspectionSource) ||
    /<meta[^>]+property=["']og:(title|description|image|type|url)["'][^>]*>/i.test(metaInspectionSource) ||
    hasOgImageFile;

  const hasOgImage =
    /\bopenGraph\s*:\s*\{[\s\S]{0,1200}?\bimages\s*:/i.test(metaInspectionSource) ||
    /<meta[^>]+property=["']og:image["'][^>]*>/i.test(metaInspectionSource) ||
    hasOgImageFile;

  const hasTwitterCard =
    /\btwitter\s*:\s*\{/i.test(metaInspectionSource) ||
    /<meta[^>]+name=["']twitter:(card|title|description|image)["'][^>]*>/i.test(metaInspectionSource) ||
    hasTwitterImageFile;

  const linkPreview = {
    hasOpenGraph,
    hasOgImage,
    hasTwitterCard
  };

  const favicon = {
    present: hasFavicon,
    files: faviconFileMatches,
    hasMetadataOrLinkTag: hasFaviconTagOrMeta
  };

  // Build corpus for business discovery
  const corpus = [
    sitefabricConfig?.name ?? "",
    sitefabricConfig?.domain ?? "",
    packageJson?.name ?? "",
    packageJson?.description ?? "",
    sharedSource,
    ...enrichedPages.map((p) => `${p.route} ${p.title} ${p.metaDescription} ${p.plainText}`)
  ].join("\n");

  const detection = detectBusinessCategory(corpus, registry);
  const cat = detection.category;
  reportProgress(3, 6, "Check essential & category pages", `category=${cat.id}, routes=${enrichedPages.length}`);
  reportProgress(
    4,
    6,
    "Check favicon, link previews & technical SEO",
    `sitemap=${hasSitemap}, robots=${hasRobots}, favicon=${hasFavicon}, og=${hasOpenGraph}, ogImage=${hasOgImage}, twitter=${hasTwitterCard}`
  );

  const businessName =
    sitefabricConfig?.name ||
    enrichedPages.find((p) => p.route === "/")?.title?.split(/[|\-–]/)[0]?.trim() ||
    packageJson?.name ||
    path.basename(absDir);

  const currency = /\bAUD\b|A\$/.test(corpus)
    ? "AUD"
    : /\bGBP\b|£/.test(corpus)
      ? "GBP"
      : /\bEUR\b|€/.test(corpus)
        ? "EUR"
        : /\$|\bUSD\b/.test(corpus)
          ? "USD"
          : "Unverified";

  const country = /\bmelbourne|sydney|brisbane|australia|\bAUD\b|\.com\.au\b/i.test(corpus)
    ? "Australia"
    : /\blondon|uk|\.co\.uk\b/i.test(corpus)
      ? "United Kingdom"
      : /\busa|united states|new york|california\b/i.test(corpus)
        ? "United States"
        : "Unverified";

  const cities = [];
  for (const city of ["Melbourne", "Sydney", "Brisbane", "Perth", "Adelaide", "London", "Austin", "Seattle", "New York", "Chicago"]) {
    if (new RegExp(`\\b${city}\\b`, "i").test(corpus)) cities.push(city);
  }

  const businessProfile = {
    schemaVersion: "1.0.0",
    businessName,
    industry: cat.industryGroup,
    categoryId: cat.id,
    categoryName: cat.name,
    subcategory: cat.name,
    categorySource: detection.source,
    businessModel: cat.businessModel,
    products: cat.id === "e-commerce" || cat.id === "saas" ? [cat.name] : [],
    services: cat.id === "e-commerce" ? [] : [cat.name],
    targetAudience: cat.customerExpectations.slice(0, 2),
    geography: {
      country,
      cities,
      serviceAreas: cities.length > 0 ? cities : [country === "Unverified" ? "Online / Unverified" : country]
    },
    languages: ["en"],
    currency,
    conversionObjectives: cat.conversionRequirements,
    customerJourney: ["Discovery", "Evaluation", "Trust Verification", "Conversion", "Confirmation"]
  };

  // Evaluate expected pages vs existing pages
  const existingRoles = new Set(enrichedPages.map((p) => p.role));
  const inPageCoverage = detectInPageCoverage(enrichedPages);

  // Detect external documentation link in shared layout / navigation
  const hasExternalDocsLink =
    /\bDOCS_URL\b/i.test(sharedSource) ||
    /https?:\/\/docs\./i.test(sharedSource) ||
    /href=["']https?:\/\/[^"']*\/docs\b/i.test(sharedSource);
  if (hasExternalDocsLink && !inPageCoverage.has("resources")) {
    inPageCoverage.set("resources", "external:docs");
    inPageCoverage.set("documentation-or-help", "external:docs");
  }

  function resolvePageAvailability(expectedPage) {
    const canonical = CANONICAL_PAGE_ALIASES[expectedPage] ?? expectedPage;
    if (existingRoles.has(expectedPage) || existingRoles.has(canonical)) {
      return { status: "PRESENT", coveredIn: null };
    }
    if (inPageCoverage.has(expectedPage)) {
      return { status: "COVERED_IN_PARENT", coveredIn: inPageCoverage.get(expectedPage) };
    }
    if (inPageCoverage.has(canonical)) {
      return { status: "COVERED_IN_PARENT", coveredIn: inPageCoverage.get(canonical) };
    }
    return { status: "MISSING", coveredIn: null };
  }

  const missingEssential = [];
  const coveredInParent = [];
  const presentEssential = [];

  for (const ep of cat.essentialPages) {
    const res = resolvePageAvailability(ep);
    if (res.status === "PRESENT") presentEssential.push(ep);
    else if (res.status === "COVERED_IN_PARENT") coveredInParent.push({ page: ep, coveredIn: res.coveredIn });
    else missingEssential.push(ep);
  }

  const missingRecommended = cat.recommendedPages.filter(
    (rp) => resolvePageAvailability(rp).status === "MISSING"
  );

  // Incomplete page analysis (including 14-point Contact Us checklist)
  reportProgress(5, 6, "Check contact, conversion & trust signals", `Evaluating ${enrichedPages.length} route(s)`);
  const incompletePages = [];
  for (const page of enrichedPages) {
    const issues = [];
    if (page.placeholders.length > 0) issues.push("Contains placeholder text");
    if (page.textLength < 80 && page.route !== "/404") issues.push("Thin or stub content lacking customer decision details");
    if (!page.title) issues.push("Missing page title");
    if (!page.metaDescription && page.route !== "/404") issues.push("Missing meta description");
    if (page.headings.filter((h) => h.level === 1).length === 0 && page.route !== "/404") {
      issues.push("Missing H1 heading");
    }

    if (page.role === "contact") {
      if (!page.hasForm) issues.push("Missing contact form");
      if (!page.hasPhone) issues.push("Missing phone number");
      if (!page.hasEmail) issues.push("Missing email address");
      if (!page.hasHours) issues.push("Missing business hours");
      if (!page.hasResponseExpectation) issues.push("Missing response-time expectations");
      if (!page.hasPrivacyNotice) issues.push("Missing privacy notice near form");
      if (!page.hasValidation) issues.push("Missing visible form validation");
      if (!page.hasConfirmation) issues.push("Missing submission confirmation messaging");
    }

    if (issues.length > 0) {
      incompletePages.push({
        route: page.route,
        role: page.role,
        relativePath: page.relativePath,
        issues
      });
    }
  }

  return {
    projectDir: absDir,
    sitefabricConfig,
    businessProfile,
    categoryDefinition: cat,
    existingPages: enrichedPages.map(({ plainText, ...rest }) => rest),
    expectedPages: {
      categoryId: cat.id,
      categoryName: cat.name,
      categorySource: detection.source,
      essential: cat.essentialPages,
      recommended: cat.recommendedPages,
      conditional: cat.conditionalPages,
      optional: cat.optionalPages
    },
    missingPages: {
      essential: missingEssential,
      recommended: missingRecommended,
      coveredInParent
    },
    incompletePages,
    duplicateGroups,
    brokenLinks,
    orphanPages,
    hasSitemap,
    hasRobots,
    hasFavicon,
    favicon,
    linkPreview,
    crmFormsConfigured: Array.isArray(sitefabricConfig?.forms) && sitefabricConfig.forms.length > 0
  };
}
