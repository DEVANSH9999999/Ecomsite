// --- ai.controllers.js ---
// AI Chatbot Controller with Hindi Language Support
app.controller('AIChatbotController', function($scope, $http, $timeout) {
  $scope.chatbot = {
    isOpen: false,
    isTyping: false,
    messages: [
      {
        type: 'bot',
        text: 'Hello! I\'m your e-commerce AI assistant. I can help you with product information, add items to cart, and tell you delivery times. What would you like to ask me?',
        timestamp: new Date()
      }
    ]
  };

  $scope.toggleChatbot = function() {
    $scope.chatbot.isOpen = !$scope.chatbot.isOpen;
    if (!$scope.chatbot.isOpen) {
      $scope.userMessage = '';
      $scope.chatbot.isTyping = false;
    }
  };

  $scope.closeChatbot = function() {
    $scope.chatbot.isOpen = false;
    $scope.userMessage = '';
    $scope.chatbot.isTyping = false;
  };

  $scope.sendMessage = function() {
    if (!$scope.userMessage || $scope.userMessage.trim() === '') return;

    const userMsg = $scope.userMessage.trim();
    
    // Add user message
    $scope.chatbot.messages.push({
      type: 'user',
      text: userMsg,
      timestamp: new Date()
    });

    $scope.userMessage = '';
    $scope.chatbot.isTyping = true;

    // Check for product-specific queries first
    const product = findProduct(userMsg);
    if (product) {
      $timeout(function() {
        $scope.chatbot.isTyping = false;
        $scope.chatbot.messages.push({
          type: 'bot',
          text: `प्रोडक्ट: ${product.name}\nकीमत: ₹${product.discountedPrice}\nस्टॉक: ${product.stock}\nविवरण: ${product.description}`,
          timestamp: new Date()
        });
      }, 600);
      return;
    }

    // Otherwise, use OpenAI for general queries with Hindi language support
    const apiKey = 'Dr2UsoMOllewjqSvAGlRWZjOWStw0wa1pxkxtwLv';
    
    // Compose a prompt with product context and English language instruction
    const productList = $scope.allProducts.slice(0, 10).map(p =>
      `${p.name} (₹${p.discountedPrice}, stock: ${p.stock})`
    ).join('; ');
    
    const prompt = `You are an AI assistant for an e-commerce site. Here are some products: ${productList}. User asked: "${userMsg}". Please answer in English and be helpful.`;

    // Use fetch instead of $http to avoid CORS issues
    fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { 
            role: 'system', 
            content: 'You are an AI assistant for an e-commerce site. Please answer in English and help the user.' 
          },
          { role: 'user', content: prompt }
        ],
        max_tokens: 300
      })
    }).then(function(response) {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return response.json();
    }).then(function(data) {
      $scope.chatbot.isTyping = false;
      $scope.chatbot.messages.push({
        type: 'bot',
        text: data.choices[0].message.content,
        timestamp: new Date()
      });
    }).catch(function(error) {
      $scope.chatbot.isTyping = false;
      // Provide fallback response when API fails
      const fallbackResponse = generateFallbackResponse(userMsg, [], []);
      $scope.chatbot.messages.push({
        type: 'bot',
        text: fallbackResponse,
        timestamp: new Date()
      });
      console.error('AI API Error:', error);
    });
  };

  $scope.handleKeyPress = function(event) {
    if (event.keyCode === 13) $scope.sendMessage();
  };

  $scope.isChatbotOpen = false;

  $scope.toggleChatbot = function() {
    $scope.isChatbotOpen = !$scope.isChatbotOpen;
  };

  $scope.closeChatbot = function() {
    $scope.isChatbotOpen = false;
  };
});

// AI Product Assistant Controller with Hindi Language Support
app.controller('AIProductAssistantController', function($scope, $http, $timeout, $window) {
  $scope.aiQuery = {
    text: '',
    response: '',
    isProcessing: false,
    timestamp: null,
    foundProducts: [],
    relatedProducts: []
  };

  $scope.askAI = function() {
    if (!$scope.aiQuery.text || $scope.aiQuery.text.trim() === '') return;

    const query = $scope.aiQuery.text.trim();
    $scope.aiQuery.isProcessing = true;

    // Check for cart-related queries
    if (isCartQuery(query)) {
      handleCartQuery(query);
      return;
    }

    // Check for delivery-related queries
    if (isDeliveryQuery(query)) {
      handleDeliveryQuery(query);
      return;
    }

    // Find products in catalog
    const foundProducts = findProductsInCatalog(query);
    const relatedProducts = findRelatedProducts(query);
    const productContext = prepareProductContext(foundProducts, relatedProducts);
    
    // Call OpenAI API with enhanced context and Hindi language support
    const apiKey = 'Dr2UsoMOllewjqSvAGlRWZjOWStw0wa1pxkxtwLv';
    
    const systemPrompt = `You are an expert AI assistant for an e-commerce website. You have access to a comprehensive product catalog and can provide detailed information about products, prices, features, and comparisons.

Always be helpful, accurate, and provide actionable information. If you found products in the catalog, mention their prices and key features. If not, provide general guidance and suggest how they might find what they're looking for. Please answer in English.`;

    const userPrompt = `User Query: "${query}"

${productContext}

Please provide a comprehensive answer that addresses the user's question. If you found relevant products, include their details. If not, provide general guidance and suggest how they might find what they're looking for.`;

    // Use fetch instead of $http to avoid CORS issues
    fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 800
      })
    }).then(function(response) {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return response.json();
    }).then(function(data) {
      $scope.aiQuery.isProcessing = false;
      $scope.aiQuery.response = formatAIResponse(data.choices[0].message.content);
      $scope.aiQuery.timestamp = new Date();
      $scope.aiQuery.foundProducts = foundProducts;
      $scope.aiQuery.relatedProducts = relatedProducts;
    }).catch(function(error) {
      $scope.aiQuery.isProcessing = false;
      // Provide fallback response when API fails
      const fallbackResponse = generateFallbackResponse(query, foundProducts, relatedProducts);
      $scope.aiQuery.response = fallbackResponse;
      $scope.aiQuery.timestamp = new Date();
      $scope.aiQuery.foundProducts = foundProducts;
      $scope.aiQuery.relatedProducts = relatedProducts;
      console.error('AI API Error:', error);
    });
  };

  // Generate fallback response when API is unavailable
  function generateFallbackResponse(query, foundProducts, relatedProducts) {
    const queryLower = query.toLowerCase();
    
    // Handle specific query types
    if (queryLower.includes('book')) {
      return generateBooksResponse(foundProducts);
    } else if (queryLower.includes('laptop') || queryLower.includes('computer')) {
      return generateElectronicsResponse(foundProducts, 'laptops');
    } else if (queryLower.includes('phone') || queryLower.includes('mobile')) {
      return generateElectronicsResponse(foundProducts, 'phones');
    } else if (queryLower.includes('headphone') || queryLower.includes('audio')) {
      return generateAudioResponse(foundProducts);
    } else if (queryLower.includes('watch') || queryLower.includes('timepiece')) {
      return generateWatchesResponse(foundProducts);
    } else if (queryLower.includes('website') || queryLower.includes('site')) {
      return generateWebsiteResponse();
    } else if (foundProducts.length > 0) {
      return generateGeneralProductResponse(foundProducts, relatedProducts);
    } else {
      return generateNoResultsResponse(query);
    }
  }

  function generateBooksResponse(foundProducts) {
    let response = '<strong>📚 Great Books Available!</strong><br><br>';
    
    if (foundProducts.length > 0) {
      response += '<strong>Found Books:</strong><br>';
      foundProducts.forEach(book => {
        response += `• <strong>${book.name}</strong> - ₹${book.discountedPrice}<br>`;
        response += `  ${book.description}<br><br>`;
      });
    } else {
      // Show some popular books even if not found in search
      const popularBooks = $scope.allProducts.filter(p => p.category === 'Books').slice(0, 5);
      response += '<strong>Popular Books in Our Collection:</strong><br>';
      popularBooks.forEach(book => {
        response += `• <strong>${book.name}</strong> - ₹${book.discountedPrice}<br>`;
        response += `  ${book.description}<br><br>`;
      });
    }
    
    response += '<strong>💡 Book Categories:</strong><br>';
    response += '• Self-help & Motivation<br>';
    response += '• Fiction & Literature<br>';
    response += '• Business & Finance<br>';
    response += '• Technology & Science<br>';
    response += '• Health & Wellness<br><br>';
    
    response += 'All books come with free delivery and great discounts!';
    
    return response;
  }

  function generateWatchesResponse(foundProducts) {
    let response = '<strong>⌚ अद्भुत घड़ियां उपलब्ध हैं!</strong><br><br>';
    
    if (foundProducts.length > 0) {
      response += '<strong>मिली घड़ियां:</strong><br>';
      foundProducts.foreach(watch => {
        response += `• <strong>${watch.name}</strong> - ₹${watch.discountedPrice}<br>`;
        response += `  ${watch.description}<br><br>`;
      });
    } else {
      // Show some popular watches even if not found in search
      const popularWatches = $scope.allProducts.filter(p => p.category === 'Watches' || p.name.toLowerCase().includes('watch')).slice(0, 5);
      response += '<strong>हमारे संग्रह में लोकप्रिय घड़ियां:</strong><br>';
      popularWatches.forEach(watch => {
        response += `• <strong>${watch.name}</strong> - ₹${watch.discountedPrice}<br>`;
        response += `  ${watch.description}<br><br>`;
      });
    }
    
    response += '<strong>⌚ घड़ी की श्रेणियां:</strong><br>';
    response += '• स्मार्ट घड़ियां<br>';
    response += '• लक्जरी घड़ियां<br>';
    response += '• स्पोर्ट्स घड़ियां<br>';
    response += '• फैशन घड़ियां<br>';
    response += '• क्लासिक घड़ियां<br><br>';
    
    response += 'सभी घड़ियां वारंटी और बड़े छूट के साथ आती हैं!';
    
    return response;
  }

  function generateWebsiteResponse() {
    let response = '<strong>🌐 हमारी वेबसाइट के बारे में!</strong><br><br>';
    
    response += '<strong>🛒 EcomSite की विशेषताएं:</strong><br>';
    response += '• <strong>AI-संचालित शॉपिंग सहायक</strong> - प्रोडक्ट्स के बारे में कुछ भी पूछें!<br>';
    response += '• <strong>स्मार्ट प्रोडक्ट सर्च</strong> - नाम, श्रेणी या कीमत से प्रोडक्ट खोजें<br>';
    response += '• <strong>व्यक्तिगत सिफारिशें</strong> - AI-सुझाए गए प्रोडक्ट्स प्राप्त करें<br>';
    response += '• <strong>कीमत भविष्यवाणी</strong> - जानें कि कीमतें कब गिर सकती हैं<br>';
    response += '• <strong>कार्ट प्रबंधन</strong> - आसानी से आइटम जोड़ें/हटाएं<br>';
    response += '• <strong>डिलीवरी ट्रैकिंग</strong> - रीयल-टाइम डिलीवरी अनुमान<br>';
    response += '• <strong>विशलिस्ट</strong> - अपने पसंदीदा आइटम सेव करें<br>';
    response += '• <strong>उपयोगकर्ता प्रोफाइल</strong> - ऑर्डर और प्राथमिकताओं को ट्रैक करें<br><br>';
    
    response += '<strong>🎯 आप क्या कर सकते हैं:</strong><br>';
    response += '• श्रेणी के अनुसार प्रोडक्ट्स ब्राउज़ करें<br>';
    response += '• AI सहायता के साथ खोजें<br>';
    response += '• प्रोडक्ट्स और कीमतों की तुलना करें<br>';
    response += '• डिलीवरी अनुमान प्राप्त करें<br>';
    response += '• AI के माध्यम से कार्ट में आइटम जोड़ें<br>';
    response += '• अपने ऑर्डर को ट्रैक करें<br><br>';
    
    response += '<strong>💡 प्रो टिप्स:</strong><br>';
    response += '• प्रोडक्ट प्रश्नों के लिए AI सहायक का उपयोग करें<br>';
    response += '• बेहतर डील के लिए कीमत भविष्यवाणी देखें<br>';
    response += '• व्यक्तिगत अनुभव के लिए खाता बनाएं<br>';
    response += '• तेजी से पहुंच के लिए त्वरित प्रश्न चिप्स का उपयोग करें<br><br>';
    
    return response;
  }

  function generateElectronicsResponse(foundProducts, type) {
    let response = `<strong>💻 बहुत अच्छे ${type.charAt(0).toUpperCase() + type.slice(1)} उपलब्ध हैं!</strong><br><br>`;
    
    if (foundProducts.length > 0) {
      response += '<strong>मिले प्रोडक्ट्स:</strong><br>';
      foundProducts.forEach(product => {
        response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
        response += `  ${product.description}<br><br>`;
      });
    } else {
      const electronics = $scope.allProducts.filter(p => p.category === 'Electronics').slice(0, 5);
      response += '<strong>लोकप्रिय इलेक्ट्रॉनिक्स:</strong><br>';
      electronics.forEach(product => {
        response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
        response += `  ${product.description}<br><br>`;
      });
    }
    
    response += '<strong>⚡ विशेषताएं:</strong><br>';
    response += '• वारंटी के साथ नवीनतम मॉडल<br>';
    response += '• प्रतिस्पर्धी मूल्य निर्धारण<br>';
    response += '• तेज डिलीवरी<br>';
    response += '• आसान रिटर्न<br><br>';
    
    return response;
  }

  function generateAudioResponse(foundProducts) {
    let response = '<strong>🎧 अद्भुत ऑडियो प्रोडक्ट्स!</strong><br><br>';
    
    if (foundProducts.length > 0) {
      response += '<strong>मिले ऑडियो प्रोडक्ट्स:</strong><br>';
      foundProducts.forEach(product => {
        response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
        response += `  ${product.description}<br><br>`;
      });
    } else {
      const audioProducts = $scope.allProducts.filter(p => p.category === 'Audio').slice(0, 5);
      response += '<strong>लोकप्रिय ऑडियो प्रोडक्ट्स:</strong><br>';
      audioProducts.forEach(product => {
        response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
        response += `  ${product.description}<br><br>`;
      });
    }
    
    response += '<strong>🎧 ऑडियो श्रेणियां:</strong><br>';
    response += '• वायरलेस हेडफोन<br>';
    response += '• वायर्ड हेडफोन<br>';
    response += '• ब्लूटूथ स्पीकर<br>';
    response += '• गेमिंग हेडसेट<br>';
    response += '• पेशेवर ऑडियो<br><br>';
    
    response += 'सभी ऑडियो प्रोडक्ट्स वारंटी और बेहतरीन साउंड क्वालिटी के साथ आते हैं!';
    
    return response;
  }

  function generateGeneralProductResponse(foundProducts, relatedProducts) {
    let response = '<strong>🛍️ प्रोडक्ट्स मिले!</strong><br><br>';
    
    if (foundProducts.length > 0) {
      response += '<strong>मिले प्रोडक्ट्स:</strong><br>';
      foundProducts.forEach(product => {
        response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
        response += `  ${product.description}<br><br>`;
      });
    }
    
    if (relatedProducts.length > 0) {
      response += '<strong>संबंधित प्रोडक्ट्स:</strong><br>';
      relatedProducts.forEach(product => {
        response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
        response += `  ${product.description}<br><br>`;
      });
    }
    
    response += '<strong>💡 शॉपिंग टिप्स:</strong><br>';
    response += '• प्रोडक्ट समीक्षाओं और रेटिंग्स की जांच करें<br>';
    response += '• श्रेणियों में कीमतों की तुलना करें<br>';
    response += '• बंडल डील देखें<br>';
    response += '• वारंटी विकल्पों पर विचार करें<br><br>';
    
    return response;
  }

  function generateNoResultsResponse(query) {
    let response = `<strong>🔍 "${query}" के लिए खोज परिणाम</strong><br><br>`;
    
    response += '<strong>❌ कोई सटीक मैच नहीं मिला, लेकिन यहाँ कुछ सुझाव हैं:</strong><br><br>';
    
    response += '<strong>📱 लोकप्रिय इलेक्ट्रॉनिक्स:</strong><br>';
    const electronics = $scope.allProducts.filter(p => p.category === 'Electronics').slice(0, 3);
    electronics.forEach(product => {
      response += `• <strong>${product.name}</strong> - ₹${product.discountedPrice}<br>`;
    });
    
    response += '<br><strong>📚 लोकप्रिय किताबें:</strong><br>';
    const books = $scope.allProducts.filter(p => p.category === 'Books').slice(0, 3);
    books.forEach(book => {
      response += `• <strong>${book.name}</strong> - ₹${book.discountedPrice}<br>`;
    });
    
    response += '<br><strong>💡 इनके लिए खोज करने का प्रयास करें:</strong><br>';
    response += '• विशिष्ट ब्रांड नाम (Apple, Samsung, आदि)<br>';
    response += '• प्रोडक्ट श्रेणी (लैपटॉप, फोन, किताबें)<br>';
    response += '• कीमत सीमा (1000 से कम, 50000 से ऊपर)<br>';
    response += '• विशेषताएं (वायरलेस, गेमिंग, प्रीमियम)<br><br>';
    
    response += 'या बेहतर प्रोडक्ट सिफारिशों के लिए हमारे AI सहायक का उपयोग करें!';
    
    return response;
  }

  // Helper functions
  function isCartQuery(query) {
    const cartKeywords = ['add to cart', 'cart mein add', 'कार्ट में जोड़ें', 'add', 'जोड़ें'];
    return cartKeywords.some(keyword => query.toLowerCase().includes(keyword));
  }

  function isDeliveryQuery(query) {
    const deliveryKeywords = ['delivery', 'delivery time', 'डिलीवरी', 'डिलीवरी टाइम', 'कब आएगा', 'when will come'];
    return deliveryKeywords.some(keyword => query.toLowerCase().includes(keyword));
  }

  function handleCartQuery(query) {
    const user = getCurrentUser();
    if (!user) {
      $scope.aiQuery.response = '<strong>⚠️ Please login first!</strong><br>You need to login to add items to cart.';
      $scope.aiQuery.isProcessing = false;
      return;
    }

    const productName = extractProductName(query);
    if (!productName) {
      $scope.aiQuery.response = '<strong>❌ Product name not found!</strong><br>Please specify the product name you want to add to cart.';
      $scope.aiQuery.isProcessing = false;
      return;
    }

    const product = findProduct(productName);
    if (!product) {
      $scope.aiQuery.response = `<strong>❌ Product not found!</strong><br>No product found with name "${productName}". Please provide the correct product name.`;
      $scope.aiQuery.isProcessing = false;
      return;
    }

    addToCartFromAI(product);
    const deliveryTime = predictDeliveryTime(product);
    
    $scope.aiQuery.response = `<strong>✅ Successfully added to cart!</strong><br><br>
    <strong>Product:</strong> ${product.name}<br>
    <strong>Price:</strong> ₹${product.discountedPrice}<br>
    <strong>Estimated Delivery:</strong> ${deliveryTime}<br><br>
    Your item has been added to cart. Go to cart page for checkout.`;
    
    $scope.aiQuery.isProcessing = false;
  }

  function handleDeliveryQuery(query) {
    const user = getCurrentUser();
    if (!user) {
      $scope.aiQuery.response = '<strong>⚠️ Please login first!</strong><br>You need to login to get delivery information.';
      $scope.aiQuery.isProcessing = false;
      return;
    }

    const cart = getUserCart(user.email);
    if (cart.length === 0) {
      $scope.aiQuery.response = '<strong>🛒 Your cart is empty!</strong><br>Add some items to cart for delivery estimates.';
      $scope.aiQuery.isProcessing = false;
      return;
    }

    const overallDelivery = predictOverallDelivery(cart);
    
    $scope.aiQuery.response = `<strong>📦 Delivery Estimate</strong><br><br>
    <strong>You have ${cart.length} items in your cart:</strong><br>`;
    
    cart.forEach(item => {
      const deliveryTime = predictDeliveryTime(item);
      $scope.aiQuery.response += `• ${item.name} - ${deliveryTime}<br>`;
    });
    
    $scope.aiQuery.response += `<br><strong>Total Delivery:</strong> ${overallDelivery}`;
    
    $scope.aiQuery.isProcessing = false;
  }

  function extractProductName(query) {
    const addKeywords = ['add', 'add to cart', 'cart mein add', 'जोड़ें', 'कार्ट में जोड़ें'];
    let productName = query;
    
    addKeywords.forEach(keyword => {
      if (productName.toLowerCase().includes(keyword.toLowerCase())) {
        productName = productName.replace(new RegExp(keyword, 'gi'), '').trim();
      }
    });
    
    return productName;
  }

  function predictDeliveryTime(product) {
    const category = product.category.toLowerCase();
    const stock = product.stock;
    
    if (category.includes('electronics') || category.includes('laptop') || category.includes('phone')) {
      return stock > 5 ? '2-3 दिन' : '5-7 दिन';
    } else if (category.includes('book')) {
      return '1-2 दिन';
    } else if (category.includes('audio')) {
      return stock > 10 ? '1-2 दिन' : '3-4 दिन';
    } else {
      return stock > 15 ? '1-2 दिन' : '3-5 दिन';
    }
  }

  function predictOverallDelivery(cart) {
    const totalValue = cart.reduce((sum, item) => sum + item.discountedPrice, 0);
    
    if (totalValue > 50000) {
      return 'Express डिलीवरी: 1-2 दिन';
    } else if (totalValue > 20000) {
      return 'Standard डिलीवरी: 2-3 दिन';
    } else {
      return 'Regular डिलीवरी: 3-5 दिन';
    }
  }

  function addToCartFromAI(product) {
    const user = getCurrentUser();
    if (!user) return;

    let cart = getUserCart(user.email);
    
    // Check if product already exists in cart
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push({
        ...product,
        quantity: 1
      });
    }
    
    setUserCart(user.email, cart);
    
    // Show alert with delivery estimate
    const deliveryTime = predictDeliveryTime(product);
    alert(`✅ ${product.name} कार्ट में जोड़ा गया!\nअनुमानित डिलीवरी: ${deliveryTime}`);
  }

  function findProductsInCatalog(query) {
    const queryLower = query.toLowerCase();
    const results = [];
    
    $scope.allProducts.forEach(product => {
      let score = 0;
      const productText = (product.name + ' ' + product.description + ' ' + product.category).toLowerCase();
      
      // Exact matches get higher scores
      if (productText.includes(queryLower)) {
        score += 10;
      }
      
      // Brand matches
      if (product.name.toLowerCase().includes(queryLower)) {
        score += 8;
      }
      
      // Category matches
      if (product.category.toLowerCase().includes(queryLower)) {
        score += 6;
      }
      
      // Price range detection
      if (queryLower.includes('under') || queryLower.includes('below') || queryLower.includes('से कम')) {
        const priceMatch = queryLower.match(/(\d+)/);
        if (priceMatch && product.discountedPrice <= parseInt(priceMatch[1])) {
          score += 5;
        }
      }
      
      if (queryLower.includes('above') || queryLower.includes('over') || queryLower.includes('से ऊपर')) {
        const priceMatch = queryLower.match(/(\d+)/);
        if (priceMatch && product.discountedPrice >= parseInt(priceMatch[1])) {
          score += 5;
        }
      }
      
      if (score > 0) {
        results.push({ ...product, score });
      }
    });
    
    // Sort by relevance score and return top 5
    return results.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  function findRelatedProducts(query) {
    const queryLower = query.toLowerCase();
    const related = [];
    
    $scope.allProducts.forEach(product => {
      const productText = (product.name + ' ' + product.description).toLowerCase();
      
      // Find products in same category
      if (productText.includes(queryLower) && !related.find(r => r.id === product.id)) {
        related.push(product);
      }
    });
    
    return related.slice(0, 3);
  }

  function prepareProductContext(foundProducts, relatedProducts) {
    let context = '';
    
    if (foundProducts.length > 0) {
      context += 'Found Products:\n';
      foundProducts.forEach(product => {
        context += `- ${product.name} (₹${product.discountedPrice}, stock: ${product.stock})\n`;
      });
    }
    
    if (relatedProducts.length > 0) {
      context += '\nRelated Products:\n';
      relatedProducts.forEach(product => {
        context += `- ${product.name} (₹${product.discountedPrice}, stock: ${product.stock})\n`;
      });
    }
    
    return context;
  }

  function formatAIResponse(response) {
    // Convert markdown-like formatting to HTML
    return response
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }

  // Quick question functions
  $scope.askCartQuestion = function() {
    $scope.aiQuery.text = 'What is in my cart and when will delivery be?';
    $scope.askAI();
  };

  $scope.askDeliveryQuestion = function() {
    $scope.aiQuery.text = 'What is my order delivery status?';
    $scope.askAI();
  };

  $scope.askAddToCart = function() {
    $scope.aiQuery.text = 'Add iPhone to cart';
    $scope.askAI();
  };

  $scope.askBooks = function() {
    $scope.aiQuery.text = 'Tell me about some good books';
    $scope.askAI();
  };

  $scope.clearResponse = function() {
    $scope.aiQuery.text = '';
    $scope.aiQuery.response = '';
    $scope.aiQuery.foundProducts = [];
    $scope.aiQuery.relatedProducts = [];
  };
});

// --- ai.search.service.js ---
app.service('AISearchService', function() {
  this.enhancedSearch = function(query, products) {
    const searchTerms = query.toLowerCase().split(' ');
    const results = [];
    
    products.forEach(product => {
      let score = 0;
      const productText = (product.name + ' ' + product.description + ' ' + product.category).toLowerCase();
      
      // Exact matches get higher scores
      searchTerms.forEach(term => {
        if (productText.includes(term)) {
          score += 10;
        }
        
        // Partial matches
        if (productText.includes(term.substring(0, Math.floor(term.length * 0.7)))) {
          score += 5;
        }
        
        // Category matches
        if (product.category.toLowerCase().includes(term)) {
          score += 8;
        }
        
        // Price range detection
        if (term.includes('under') || term.includes('below')) {
          const priceMatch = term.match(/(\d+)/);
          if (priceMatch && product.discountedPrice <= parseInt(priceMatch[1])) {
            score += 15;
          }
        }
        
        if (term.includes('above') || term.includes('over')) {
          const priceMatch = term.match(/(\d+)/);
          if (priceMatch && product.discountedPrice >= parseInt(priceMatch[1])) {
            score += 15;
          }
        }
      });
      
      if (score > 0) {
        results.push({ product, score });
      }
    });
    
    // Sort by relevance score
    results.sort((a, b) => b.score - a.score);
    return results.map(r => r.product);
  };
});
      
    
    
    // Sort by relevance score
    results.sort((a, b) => b.score - a.score);
    return results.map(r => r.product);
    // Sort by relevance score
    results.sort((a, b) => b.score - a.score);
    return results.map(r => r.product);


