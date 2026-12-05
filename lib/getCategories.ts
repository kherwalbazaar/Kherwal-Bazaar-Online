import { getCategories as getSheetCategories } from "./googleSheet";

export type Category = {
    category: string;
    image?: string;
    id?: number;
    title?: string;
    slug?: string;
};

export async function getCategories(): Promise<Category[]> {
    return getSheetCategories();
}
