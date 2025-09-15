// This file is now redundant if you have split all code into the new JS files:
// - app.module.js
// - app.utils.js
// - app.data.js
// - main.controller.js
// - product.controller.js
// - profile.controller.js
// - app.run.js
// - ai.controllers.js
// - ai.search.service.js
// You can safely delete app.js if all code is moved and your HTML references the new files.

app.controller("ProductController", function ($scope, $routeParams, ProductService) {
    var productId = $routeParams.id;
    $scope.product = ProductService.getById(productId);

    if (!$scope.product) {
        $scope.notFound = true;
    }
});

app.config(function($routeProvider) {
    $routeProvider
      // ...other routes...
      .when("/products/:id", {
          templateUrl: "product-details.html",
          controller: "ProductController"
      })
      .otherwise({
          redirectTo: "/"
      });
});


