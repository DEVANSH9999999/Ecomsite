app.controller('MainController', function ($scope, $window) {
  $scope.products = PRODUCT_DATA.map(p => ({...p}));
  $scope.categories = ['All', ...new Set($scope.products.map(p => p.category))];
  $scope.selectedCategory = 'All';
  $scope.searchQuery = '';
  $scope.showOnlyDiscounts = false;

  $scope.filterProducts = function (product) {
    var matchesCategory = $scope.selectedCategory === 'All' || product.category === $scope.selectedCategory;
    var matchesSearch = !$scope.searchQuery || product.name.toLowerCase().includes($scope.searchQuery.toLowerCase());
    var matchesDiscount = !$scope.showOnlyDiscounts || (product.discountedPrice < product.originalPrice);
    return matchesCategory && matchesSearch && matchesDiscount;
  };

  $scope.getDiscountPercent = function(product) {
    if (product.discountedPrice < product.originalPrice) {
      return Math.round(100 * (product.originalPrice - product.discountedPrice) / product.originalPrice);
    }
    return 0;
  };

  $scope.lowStock = function (product) {
    return product.stock < 3;
  };

  $scope.isLoggedIn = function () {
    return !!getCurrentUser();
  };

  $scope.getCategoryIcon = function(cat) {
    const icons = {
      'Electronics': '💻',
      'Audio': '🎧',
      'Accessories': '🎒',
      'Clothing': '👕',
      'Sports': '🏀',
      'Books': '📚',
      'Home': '🏠',
      'Beauty': '💄',
      'Toys': '🧸',
      'Stationery': '✏️',
      'Bags': '👜',
      'Groceries': '🥦',
      'Kitchen': '🍳',
      'Shoes': '👟',
      'Watches': '⌚'
    };
    return icons[cat] || '🛍️';
  };

  $scope.selectCategoryAndScroll = function(cat) {
    $scope.selectedCategory = cat;
    setTimeout(function() {
      var anchor = document.getElementById('product-list-anchor');
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  };

  // --- Cart logic per user ---
  $scope.cart = [];
  $scope.budget = 0;
  $scope.loadCart = function () {
    var user = getCurrentUser();
    if (user) {
      $scope.cart = getUserCart(user.email);
      $scope.budget = getUserBudget(user.email);
    } else {
      $scope.cart = [];
      $scope.budget = 0;
    }
  };
  $scope.loadCart();

  $scope.addToCart = function (product) {
    var user = getCurrentUser();
    if (!user) {
      $window.location.href = 'login.html';
      return;
    }
    let cart = getUserCart(user.email);
    let cartItem = cart.find(item => item.id === product.id);
    if (product.stock === 0) return;
    if (cartItem) {
      if (cartItem.quantity < product.stock) {
        cartItem.quantity++;
      }
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    setUserCart(user.email, cart);
    $scope.cart = getUserCart(user.email); // Always reload cart from storage
    product.stock--; // Reduce stock for session only
  };

  $scope.removeFromCart = function (product) {
    var user = getCurrentUser();
    if (!user) return;
    let cart = getUserCart(user.email);
    cart = cart.filter(item => item.id !== product.id);
    setUserCart(user.email, cart);
    $scope.cart = getUserCart(user.email);
  };

  $scope.updateQuantity = function (product, delta) {
    var user = getCurrentUser();
    if (!user) return;
    let cart = getUserCart(user.email);
    let cartItem = cart.find(item => item.id === product.id);
    if (cartItem) {
      if (delta > 0 && cartItem.quantity >= cartItem.stock) return; // Prevent exceeding stock
      cartItem.quantity += delta;
      if (cartItem.quantity < 1) cartItem.quantity = 1;
    }
    setUserCart(user.email, cart);
    $scope.cart = getUserCart(user.email);
  };

  $scope.getSubtotal = function () {
    return $scope.cart.reduce((sum, item) => sum + item.discountedPrice * item.quantity, 0);
  };

  $scope.getTotalItems = function () {
    return $scope.cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  $scope.setBudget = function () {
    var user = getCurrentUser();
    if (!user) return;
    var val = prompt('Set your budget (₹):', $scope.budget || '');
    if (val !== null && !isNaN(val) && Number(val) > 0) {
      setUserBudget(user.email, Number(val));
      $scope.budget = Number(val);
      $scope.$applyAsync();
    }
  };

  $scope.checkout = function () {
    var user = getCurrentUser();
    if (!user) {
      $window.location.href = 'login.html';
      return;
    }
    let cart = getUserCart(user.email);
    if (cart.length === 0) return;
    let orders = getUserOrders(user.email);
    let order = {
      id: Date.now(),
      date: new Date().toLocaleString(),
      total: $scope.getSubtotal(),
      items: cart
    };
    orders.push(order);
    setUserOrders(user.email, orders);
    setUserCart(user.email, []);
    $scope.loadCart();
    
    // Auto-start delivery tracking for the new order
    $scope.startDeliveryTracking(order.id);
    
    alert('Order Placed! Delivery tracking started automatically.');
  };

  // --- Wishlist logic ---
  $scope.wishlist = [];
  $scope.loadWishlist = function () {
    var user = getCurrentUser();
    if (user) {
      $scope.wishlist = getUserWishlist(user.email);
    } else {
      $scope.wishlist = [];
    }
  };
  $scope.loadWishlist();

  $scope.addToWishlist = function(product) {
    var user = getCurrentUser();
    if (!user) {
      $window.location.href = 'login.html';
      return;
    }
    let wishlist = getUserWishlist(user.email);
    if (!wishlist.find(item => item.id === product.id)) {
      wishlist.push(product);
      setUserWishlist(user.email, wishlist);
      $scope.loadWishlist();
    }
  };
  $scope.removeFromWishlist = function(product) {
    var user = getCurrentUser();
    if (!user) return;
    let wishlist = getUserWishlist(user.email);
    wishlist = wishlist.filter(item => item.id !== product.id);
    setUserWishlist(user.email, wishlist);
    $scope.loadWishlist();
  };

  // --- Discount filter toggle ---
  $scope.toggleDiscounts = function() {
    $scope.showOnlyDiscounts = !$scope.showOnlyDiscounts;
  };

  // --- Budget alert on cart update ---
  $scope.$watch($scope.getSubtotal, function(newVal) {
    if ($scope.budget > 0 && newVal > $scope.budget) {
      alert("You've exceeded your budget!");
    }
  });

  // --- Reset Budget Function ---
  $scope.resetBudget = function() {
    var user = getCurrentUser();
    if (!user) return;
    if (confirm('Are you sure you want to reset your budget to ₹0?')) {
      setUserBudget(user.email, 0);
      $scope.budget = 0;
      $scope.$applyAsync();
    }
  };

  // --- Recommended Products Logic ---
  $scope.getRecommendedProducts = function() {
    var user = getCurrentUser();
    if (!user) return [];
    
    // Get user's purchase history
    let orders = getUserOrders(user.email);
    let purchaseHistory = [];
    
    // Extract all purchased products
    orders.forEach(order => {
      order.items.forEach(item => {
        purchaseHistory.push(item.category);
      });
    });
    
    // Find most purchased category
    let categoryCount = {};
    purchaseHistory.forEach(cat => {
      categoryCount[cat] = (categoryCount[cat] || 0) + 1;
    });
    
    let topCategory = Object.keys(categoryCount).sort((a, b) => 
      categoryCount[b] - categoryCount[a]
    )[0];
    
    // Return products from top category (excluding already purchased)
    let purchasedIds = new Set();
    orders.forEach(order => {
      order.items.forEach(item => {
        purchasedIds.add(item.id);
      });
    });
    
    return $scope.products.filter(p => 
      p.category === topCategory && 
      !purchasedIds.has(p.id)
    ).slice(0, 4);
  };

  // --- Live Delivery Tracking ---
  $scope.deliveryTracking = {
    isActive: false,
    isPaused: false,
    isDelivered: false, // <-- add this property
    currentOrder: null,
    deliveryTime: 5, // 5 minutes
    remainingTime: 0,
    currentLocation: 'Warehouse',
    trackingInterval: null,
    locations: [
      'Warehouse',
      'Sorting Center',
      'Local Hub',
      'Out for Delivery',
      'Delivered'
    ],
    currentLocationIndex: 0
  };

  $scope.startDeliveryTracking = function(orderId) {
    var user = getCurrentUser();
    if (!user) return;

    let orders = getUserOrders(user.email);
    let order = orders.find(o => o.id === orderId);

    if (!order) return;

    $scope.deliveryTracking.currentOrder = order;
    $scope.deliveryTracking.isActive = true;
    $scope.deliveryTracking.isPaused = false;
    $scope.deliveryTracking.isDelivered = false; // reset delivered state
    $scope.deliveryTracking.remainingTime = $scope.deliveryTracking.deliveryTime * 60; // Convert to seconds
    $scope.deliveryTracking.currentLocationIndex = 0;
    $scope.deliveryTracking.currentLocation = $scope.deliveryTracking.locations[0];

    // Start tracking timer
    $scope.deliveryTracking.trackingInterval = setInterval(function() {
      if (!$scope.deliveryTracking.isPaused) {
        $scope.deliveryTracking.remainingTime--;

        // Update location based on progress
        let progress = 1 - ($scope.deliveryTracking.remainingTime / ($scope.deliveryTracking.deliveryTime * 60));
        let newLocationIndex = Math.floor(progress * ($scope.deliveryTracking.locations.length - 1));

        if (newLocationIndex !== $scope.deliveryTracking.currentLocationIndex) {
          $scope.deliveryTracking.currentLocationIndex = newLocationIndex;
          $scope.deliveryTracking.currentLocation = $scope.deliveryTracking.locations[newLocationIndex];
        }

        // ✅ Check if delivery is complete
        if ($scope.deliveryTracking.remainingTime <= 0 ||
            $scope.deliveryTracking.currentLocation === 'Delivered') {
          $scope.deliveryTracking.currentLocation = 'Delivered';
          $scope.deliveryTracking.isActive = false;
          $scope.deliveryTracking.isDelivered = true;   // mark as delivered
          clearInterval($scope.deliveryTracking.trackingInterval);
          $scope.deliveryTracking.trackingInterval = null;
        }

        $scope.$applyAsync();
      }
    }, 1000);
  };

  $scope.pauseDeliveryTracking = function() {
    $scope.deliveryTracking.isPaused = !$scope.deliveryTracking.isPaused;
  };

  $scope.stopDeliveryTracking = function() {
    if ($scope.deliveryTracking.trackingInterval) {
      clearInterval($scope.deliveryTracking.trackingInterval);
      $scope.deliveryTracking.trackingInterval = null;
    }
    $scope.deliveryTracking.isActive = false;
    $scope.deliveryTracking.isPaused = false;
    $scope.deliveryTracking.currentOrder = null;
  };

  // Format time for display
  $scope.formatTime = function(seconds) {
    let mins = Math.floor(seconds / 60);
    let secs = seconds % 60;
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
  };

  // Clean up tracking when page is closed/unloaded
  window.addEventListener('beforeunload', function() {
    if ($scope.deliveryTracking.trackingInterval) {
      clearInterval($scope.deliveryTracking.trackingInterval);
    }
  });

  // --- UI States ---
$scope.isCartOpen = false;
$scope.isChatbotOpen = false;
$scope.showPaymentModal = false;
$scope.paymentMethod = '';

// --- Cart Toggle ---
$scope.openCart = function() {
  $scope.isCartOpen = true;
  $scope.isChatbotOpen = false;   // close chatbot if open
  $scope.showPaymentModal = false;
};
$scope.closeCart = function() {
  $scope.isCartOpen = false;
  $scope.showPaymentModal = false;
};

// --- Payment Flow ---
$scope.openPaymentModal = function() {
  $scope.paymentMethod = '';
  $scope.showPaymentModal = true;
  $scope.isCartOpen = false;      // close cart while paying
  $scope.isChatbotOpen = false;   // close chatbot while paying
};
$scope.closePaymentModal = function() {
  $scope.showPaymentModal = false;
};
$scope.payNow = function() {
  $scope.showPaymentModal = false;
  $scope.checkout();
  setTimeout(function() {
    alert('Payment successful! Order Placed! Delivery tracking started automatically.');
  }, 100);
};

$scope.payment = {
  method: null
};

$scope.proceedPayment = function() {
  if (!$scope.payment.method) {
    alert("Please select a payment method!");
    return;
  }

  if ($scope.payment.method === "cod") {
    alert("Order placed successfully with Cash on Delivery!");
    window.location.href = "#!/profile";
  } else {
    alert("Redirecting to payment gateway for " + $scope.payment.method.toUpperCase());
  }
};

// --- Chatbot Toggle ---
$scope.toggleChatbot = function() {
  $scope.isChatbotOpen = !$scope.isChatbotOpen;
  if ($scope.isChatbotOpen) {
    $scope.isCartOpen = false;      // close cart
    $scope.showPaymentModal = false; // close payment
  }
};
$scope.closeChatbot = function() {
  $scope.isChatbotOpen = false;
};

  // Redirect to login if not logged in (for cart page)
  if (window.location.pathname.endsWith('cart.html') && !$scope.isLoggedIn()) {
    $window.location.href = 'login.html';
  }
});
  if (window.location.pathname.endsWith('cart.html') && !$scope.isLoggedIn()) {
    $window.location.href = 'login.html';
  }

