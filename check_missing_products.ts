
type CategoryInfo = {
    title: string;
    productSlugs: string[];
};

const { products = {}, categories } = require('./lib/products') as {
    products?: Record<string, unknown>;
    categories: Record<string, CategoryInfo>;
};

console.log("Checking for missing products referenced in categories...");

Object.entries(categories).forEach(([catKey, catInfo]: [string, CategoryInfo]) => {
    console.log(`Checking category: ${catInfo.title} (${catKey})`);
    catInfo.productSlugs.forEach((slug: string) => {
        if (!products[slug]) {
            console.log(`[MISSING] Category '${catKey}' references slug '${slug}' which is NOT in 'products'.`);
        }
    });
});
