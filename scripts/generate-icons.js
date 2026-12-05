const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputImage = path.join(__dirname, '..', 'public', 'new-logo.jpg');
const outputDir = path.join(__dirname, '..', 'public', 'icons');

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

const sizes = [
    { size: 16, name: 'favicon-16x16.png' },
    { size: 32, name: 'favicon-32x32.png' },
    { size: 192, name: 'icon-192x192.png' },
    { size: 512, name: 'icon-512x512.png' },
    { size: 180, name: 'apple-touch-icon.png' },
];

async function generateIcons() {
    console.log('Starting icon generation...');

    for (const { size, name } of sizes) {
        try {
            await sharp(inputImage)
                .resize(size, size, {
                    fit: 'contain',
                    background: { r: 255, g: 255, b: 255, alpha: 1 }
                })
                .png()
                .toFile(path.join(outputDir, name));
            console.log(`✓ Generated ${name} (${size}x${size})`);
        } catch (error) {
            console.error(`✗ Failed to generate ${name}:`, error.message);
        }
    }

    // Generate favicon.ico (32x32)
    try {
        await sharp(inputImage)
            .resize(32, 32, {
                fit: 'contain',
                background: { r: 255, g: 255, b: 255, alpha: 1 }
            })
            .png()
            .toFile(path.join(__dirname, '..', 'public', 'favicon.ico'));
        console.log('✓ Generated favicon.ico');
    } catch (error) {
        console.error('✗ Failed to generate favicon.ico:', error.message);
    }

    console.log('\nIcon generation complete!');
}

generateIcons().catch(console.error);
