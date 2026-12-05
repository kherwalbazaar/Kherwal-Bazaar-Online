
const { menProducts } = require('./lib/Men');
const { womenProducts } = require('./lib/Women');
const { kidsProducts } = require('./lib/Kids');
const { tshirtsProducts } = require('./lib/TShirts');
const { bagsProducts } = require('./lib/Bags');
const { blouseProducts } = require('./lib/Blouse');
const { gamchhaProducts } = require('./lib/Gamchha');
const { bookProducts } = require('./lib/Books');
const { innerwearProducts } = require('./lib/Innerwear');

const sets = [
    { name: 'Men', data: menProducts, isFixed: true }, // we know Men is fixed in lib/products.ts
    { name: 'Women', data: womenProducts },
    { name: 'Kids', data: kidsProducts },
    { name: 'TShirts', data: tshirtsProducts },
    { name: 'Bags', data: bagsProducts },
    { name: 'Blouse', data: blouseProducts },
    { name: 'Gamchha', data: gamchhaProducts },
    { name: 'Books', data: bookProducts },
    { name: 'Innerwear', data: innerwearProducts, isFixed: true }, // we know Inner is fixed
];

sets.forEach(({ name, data, isFixed }) => {
    if (isFixed) return;
    console.log(`Checking ${name}...`);
    Object.entries(data as Record<string, { slug: string }>).forEach(([key, product]) => {
        if (key !== product.slug) {
            console.log(`[${name}] Mismatch: Key '${key}' !== Slug '${product.slug}'`);
        }
    });
});
