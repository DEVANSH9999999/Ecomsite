app.controller("ProductController", function ($scope, $window) {
    // Load all products
    $scope.products = PRODUCT_DATA;

    // Get product ID from URL (?id=1)
    const urlParams = new URLSearchParams(window.location.search);
    const productId = parseInt(urlParams.get("id"));
    $scope.product = $scope.products.find(p => p.id === productId);

    // If product not found
    if (!$scope.product) {
        $scope.error = "Product not found.";
        return;
    }

    // Add-to-cart logic
    $scope.cart = [];
    $scope.addToCart = function (product) {
        if (product.stock === 0) return;
        let cartItem = $scope.cart.find(item => item.id === product.id);
        if (cartItem) {
            cartItem.quantity++;
        } else {
            $scope.cart.push({ ...product, quantity: 1 });
        }
        product.stock--;
    };

    $scope.isLoggedIn = function () {
        return !!getCurrentUser();
    };

    $scope.logout = function () {
        localStorage.removeItem("currentUser");
        $window.location.href = "login.html";
    };
});
