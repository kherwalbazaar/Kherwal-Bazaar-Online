import { pullExternalProducts } from "./catalogExternalSync";

export type Product = {
    slug: string;
    name: string;
    price: number;
    sellingPrice?: number;
    image: string;
    quantity?: number;
    category?: string;
    categorySlug?: string;
    discountPercent?: number; // Computed helper
};

const GOOGLE_SHEET_API_URL = "https://script.google.com/macros/s/AKfycbw6YxbL9aG5t51zl0ydSNZKsX0TJXYYceCTMVj92yV6Iub0m4W8MPd2sYKuZD9HhFYD7g/exec";

const CACHE_TTL_MS = 60 * 1000; // 60 seconds
let cachedProducts: Product[] | null = null;
let cachedAt = 0;
let inFlightFetch: Promise<Product[]> | null = null;

export function invalidateProductsCache() {
    cachedProducts = null;
    cachedAt = 0;
    inFlightFetch = null;
}

async function fetchProductsFromSheet(): Promise<Product[]> {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);

        const res = await fetch(GOOGLE_SHEET_API_URL, {
            next: { revalidate: 60 },
            signal: controller.signal,
        });
        clearTimeout(timer);

        const text = await res.text();
        let rawProducts: any[] = [];

        try {
            rawProducts = JSON.parse(text);
        } catch (error) {
            console.error("Google Sheet API returned non-JSON:", text);
            return cachedProducts ?? [];
        }

        if (!Array.isArray(rawProducts)) {
            console.error("Google Sheet API returned non-array:", rawProducts);
            return cachedProducts ?? [];
        }

        const products = rawProducts.map((p) => {
            const price = Number(p.price);
            const sellingPrice = p.sellingPrice ? Number(p.sellingPrice) : (p.salePrice ? Number(p.salePrice) : undefined);

            const offset = sellingPrice ? price - sellingPrice : 0;
            const discountPercent = (price > 0 && sellingPrice)
                ? Math.round((offset / price) * 100)
                : 0;

            return {
                ...p,
                price,
                sellingPrice,
                discountPercent,
                category: (p.category || p.categorySlug) ? String(p.category || p.categorySlug) : undefined,
                categorySlug: p.categorySlug ? String(p.categorySlug) : undefined,
            };
        });

        const uniqueMap = new Map(products.map(item => [item.slug, item]));
        const externalProducts = await pullExternalProducts();
        for (const ext of externalProducts) {
            if (ext.slug && !uniqueMap.has(ext.slug)) {
                uniqueMap.set(ext.slug, ext);
            }
        }
        const uniqueProducts = Array.from(uniqueMap.values());
        cachedProducts = uniqueProducts;
        cachedAt = Date.now();
        return uniqueProducts;
    } catch (error) {
        console.error("Failed to fetch products:", error);
        if (cachedProducts) return cachedProducts;
        const externalProducts = await pullExternalProducts().catch(() => []);
        return externalProducts;
    }
}

export async function getProducts(forceRefresh = false): Promise<Product[]> {
    const now = Date.now();
    if (!forceRefresh && cachedProducts && now - cachedAt < CACHE_TTL_MS) {
        return cachedProducts;
    }

    if (!forceRefresh && inFlightFetch) {
        return inFlightFetch;
    }

    inFlightFetch = fetchProductsFromSheet().finally(() => {
        inFlightFetch = null;
    });

    return inFlightFetch;
}

/**
 * Get products filtered by category slug
 */
export async function getProductsByCategory(
    categorySlug: string
): Promise<Product[]> {
    const products = await getProducts();
    return products.filter(
        (p) => p.category?.toLowerCase().trim() === categorySlug.toLowerCase().trim()
    );
}

/**
 * Get a single product by its slug
 */
export async function getProductBySlug(
    slug: string
): Promise<Product | undefined> {
    const products = await getProducts();
    return products.find((p) => p.slug === slug);
}

/**
 * Get new arrivals (reverse order)
 */
export async function getNewArrivals(count = 10): Promise<Product[]> {
    const products = await getProducts();
    return [...products].reverse().slice(0, count);
}

/**
 * Get all unique categories
 */
export async function getAllCategories(): Promise<string[]> {
    const products = await getProducts();
    const categories = new Set(products.map((p) => p.category).filter(Boolean));
    return Array.from(categories) as string[];
}
