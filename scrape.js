(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));

    // হোমপেজ থেকে ক্যাটাগরি লিঙ্ক কালেক্ট
    const categoryLinks = Array.from(document.querySelectorAll('.category-card')).slice(0, 5); // প্রথম ৫টা ক্যাটাগরি

    const categories = [];

    for (const catLink of categoryLinks) {
        const categoryName = catLink.querySelector('span')?.textContent.trim() || 'Unknown';
        const categoryUrl = catLink.href || '';

        if (!categoryUrl) {
            console.warn(`⚠️ No URL for category: ${categoryName}`);
            continue;
        }

        console.log(`📁 Category: ${categoryName} (${categoryUrl})`);

        try {
            const products = [];
            let page = 1;
            let hasNextPage = true;

            // পেজিনেশন লুপ
            while (hasNextPage) {
                const pageUrl = page === 1 ? categoryUrl : `${categoryUrl}?page=${page}`;
                console.log(`   📄 Fetching page ${page}: ${pageUrl}`);

                try {
                    const catRes = await fetch(pageUrl);
                    if (!catRes.ok) throw new Error(`HTTP error ${catRes.status}`);
                    const catHtml = await catRes.text();
                    const catDoc = new DOMParser().parseFromString(catHtml, 'text/html');

                    // প্রোডাক্ট কার্ড সিলেক্টর
                    const productCards = Array.from(catDoc.querySelectorAll('.product-item, .product-inner, .p-item'));

                    if (productCards.length === 0) {
                        console.log(`   ⚠️ No products found on page ${page}`);
                        hasNextPage = false;
                        break;
                    }

                    for (const card of productCards) {
                        const titleEl = card.querySelector('.product-name a, h2 a, h3 a, .p-item-name a');
                        const priceEl = card.querySelector('.product-price span, .price, .p-price');
                        const imageEl = card.querySelector('.product-img img, img');
                        const linkEl = card.querySelector('a');

                        if (!titleEl || !linkEl) continue;

                        const productName = titleEl.textContent.trim();
                        const productLink = linkEl.href || '';
                        const price = priceEl ? priceEl.textContent.trim() : 'N/A';
                        const imageUrl = imageEl ? imageEl.src : 'N/A';

                        if (!productLink) continue;

                        console.log(`     🔍 ${productName} (${price})`);

                        // প্রোডাক্ট ডিটেইলস
                        try {
                            const prodRes = await fetch(productLink);
                            if (!prodRes.ok) throw new Error(`HTTP error ${prodRes.status}`);
                            const prodHtml = await prodRes.text();
                            const prodDoc = new DOMParser().parseFromString(prodHtml, 'text/html');

                            // বর্ণনা
                            const descEl = prodDoc.querySelector('.product-description, .short-description, .tab-content #description');
                            const description = descEl ? descEl.textContent.trim() : 'No description found';

                            // স্পেসিফিকেশন
                            const specsEl = prodDoc.querySelector('.specifications table, .spec-table, .product-specs');
                            const specs = {};
                            if (specsEl) {
                                const rows = specsEl.querySelectorAll('tr, li');
                                rows.forEach(row => {
                                    const key = row.querySelector('th, .key, td:first-child')?.textContent.trim();
                                    const value = row.querySelector('td, .value, td:last-child')?.textContent.trim();
                                    if (key && value) specs[key] = value;
                                });
                            }

                            // অতিরিক্ত ছবি
                            const additionalImages = Array.from(prodDoc.querySelectorAll('.additional-images img, .product-gallery img, .slider img'))
                                .map(img => img.src)
                                .filter(src => src && src.includes('product'));

                            products.push({
                                productName,
                                productLink,
                                price,
                                imageUrl,
                                productDescription: description,
                                specifications: specs,
                                additionalImages
                            });
                        } catch (err) {
                            console.warn(`     ⚠️ Failed to fetch product details for ${productName}: ${err.message}`);
                            products.push({
                                productName,
                                productLink,
                                price,
                                imageUrl,
                                productDescription: 'Failed to fetch',
                                specifications: {},
                                additionalImages: []
                            });
                        }

                        await wait(2000); // প্রোডাক্টের মধ্যে ডিলে
                    }

                    // পেজিনেশন চেক
                    const nextPageLink = catDoc.querySelector('.pagination a.next, .pagination a[rel="next"]');
                    hasNextPage = !!nextPageLink;
                    page++;
                    await wait(3000); // পেজের মধ্যে ডিলে
                } catch (pageErr) {
                    console.warn(`   ❌ Page ${page} error for ${categoryName}: ${pageErr.message}`);
                    hasNextPage = false;
                }
            }

            categories.push({
                categoryName,
                categoryLink: categoryUrl,
                products
            });

            await wait(3000); // ক্যাটাগরির মধ্যে ডিলে
        } catch (err) {
            console.warn(`❌ Failed to fetch category ${categoryName}: ${err.message}`);
            categories.push({
                categoryName,
                categoryLink: categoryUrl,
                products: []
            });
        }
    }

    const finalData = { categories };

    console.log('✅ All Done!');
    console.log(JSON.stringify(finalData, null, 2));

    // JSON ডাউনলোড
    const blob = new Blob([JSON.stringify(finalData, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'techland-products.json';
    link.click();
})();