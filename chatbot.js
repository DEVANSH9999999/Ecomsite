function parseAndSearch(input) {
    input = input.toLowerCase();
    let category = null;
    let maxPrice = null;

    const categories = [
        "electronics",
        "audio",
        "accessories",
        "books",
        "home",
        "beauty",
        "toys",
        "stationery",
        "bags",
        "groceries",
        "kitchen",
        "shoes",
        "watches",
        "baby products",
        "pet supplies",
        "musical instruments",
        "gardening",
        "automotive",
        "jewellery & accessories"
    ];
    
    for (const cat of categories) {
        if (input.includes(cat)) {
            category = cat;
            break;
        }
    }

    const priceMatch = input.match(/under ₹?(\d+)/);
    if (priceMatch) maxPrice = parseInt(priceMatch[1]);

    const results = PRODUCT_DATA.filter(p => {
        let match = true;
        if (category && p.category.toLowerCase() !== category) match = false;
        if (maxPrice !== null && (p.discountedPrice || p.price) > maxPrice) match = false;
        return match;
    });

    return results;
}

function recommendProducts() {
    return PRODUCT_DATA
        .filter(p => p.stock > 20)
        .slice(0, 3);
}

function suggestCombos() {
    return [
        { combo: ["Cotton Shirt", "Running Shoes"], description: "Popular Fashion Combo for style & comfort!" },
        { combo: ["Wireless Mouse", "Laptop Stand"], description: "Great Electronics Combo for productivity!" }
    ];
}

function runChatbot() {
    const userInput = document.getElementById('userInput').value;

    let responseHTML = '';

    if (userInput.toLowerCase().includes('recommend')) {
        const recommended = recommendProducts();
        responseHTML += '<h3>Top Recommendations:</h3>';
        responseHTML += recommended.map(p =>
            `<div><b>${p.name}</b> (${p.category}) – ₹${p.discountedPrice || p.price} – Stock: ${p.stock}</div>`
        ).join('');
    } else if (userInput.toLowerCase().includes('combo')) {
        const combos = suggestCombos();
        responseHTML += '<h3>Suggested Product Combos:</h3>';
        responseHTML += combos.map(c =>
            `<div><b>Combo:</b> ${c.combo.join(' + ')}<br>${c.description}</div>`
        ).join('');
    } else {
        const results = parseAndSearch(userInput);
        responseHTML += '<h3>Search Results:</h3>';
        responseHTML += results.length
            ? results.map(p =>
                `<div><b>${p.name}</b> (${p.category}) – ₹${p.discountedPrice || p.price} – Stock: ${p.stock}</div>`).join('')
            : '<div>No matching products found.</div>';
    }

    document.getElementById('results').innerHTML = responseHTML;
}
