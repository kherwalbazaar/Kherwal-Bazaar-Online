
export type SimpleProduct = {
    id: string;
    name: string;
    price: number;
    image: string;
}

export const catalog = [
    {
        slug: "men-shirt-1",
        productName: "Classic Men Shirt",
        price: 999,
        category: "Men",
        image: "/placeholder.jpg",
        quantity: 10,
    },
    {
        slug: "women-saree-1",
        productName: "Silk Saree",
        price: 2999,
        category: "Women",
        image: "/placeholder.jpg",
        quantity: 5,
    },
]

export const categories = {
    inner: { title: "Inner", productSlugs: [] },
    man: { title: "Man", productSlugs: ["men-shirt-1"] },
    women: { title: "Women", productSlugs: ["women-saree-1"] },
    kids: { title: "Kids", productSlugs: [] },
    books: { title: "Books", productSlugs: [] },
    "t-shirts": { title: "T-Shirts", productSlugs: [] },
    bags: { title: "Bags", productSlugs: [] },
    blouse: { title: "Blouse", productSlugs: [] },
    gamchha: { title: "Gamchha", productSlugs: [] },
}

export const categoryIcons: Record<string, string> = {
    inner: "https://via.placeholder.com/50",
    man: "https://via.placeholder.com/50",
    women: "https://via.placeholder.com/50",
    kids: "https://via.placeholder.com/50",
    books: "https://via.placeholder.com/50",
    "t-shirts": "https://via.placeholder.com/50",
    bags: "https://via.placeholder.com/50",
    blouse: "https://via.placeholder.com/50",
    gamchha: "https://via.placeholder.com/50",
}

export const productsByCategory: Record<string, SimpleProduct[]> = catalog.reduce(
    (acc, item) => {
        if (!acc[item.category]) {
            acc[item.category] = [];
        }
        acc[item.category].push({
            id: item.slug,
            name: item.productName,
            price: item.price,
            image: item.image,
        });
        return acc;
    },
    {} as Record<string, SimpleProduct[]>
);
