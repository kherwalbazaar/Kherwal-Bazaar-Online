import { productsByCategory, type SimpleProduct } from "./products"

export type GroupedProducts = Record<string, SimpleProduct[]>

// Matches requested shape: export const products = { Category: [{ id, name, price, image }], ... }
export const products: GroupedProducts = productsByCategory
