app.controller("ProfileController", function ($scope, $window, $interval) {
  $scope.user = getCurrentUser();
  if (!$scope.user) {
    $window.location.href = "login.html";
    return;
  }

  $scope.orders = getUserOrders($scope.user.email);

  // Live delivery tracking state
  $scope.deliveryTracking = {
    currentOrder: null,
    locations: ["Warehouse", "Dispatched", "In Transit", "Out for Delivery", "Delivered"],
    currentLocationIndex: 0,
    currentLocation: "",
    remainingTime: 0,
    isPaused: false,
    isDelivered: false,
    timer: null,
  };

  // Start tracking
  $scope.startTracking = function (order) {
    $scope.deliveryTracking.currentOrder = order;
    $scope.deliveryTracking.currentLocationIndex = 0;
    $scope.deliveryTracking.currentLocation = $scope.deliveryTracking.locations[0];
    $scope.deliveryTracking.remainingTime = 60; // seconds per step
    $scope.deliveryTracking.isPaused = false;
    $scope.deliveryTracking.isDelivered = false;

    if ($scope.deliveryTracking.timer) {
      $interval.cancel($scope.deliveryTracking.timer);
    }

    $scope.deliveryTracking.timer = $interval(function () {
      if (!$scope.deliveryTracking.isPaused && !$scope.deliveryTracking.isDelivered) {
        if ($scope.deliveryTracking.remainingTime > 0) {
          $scope.deliveryTracking.remainingTime--;
        } else {
          if ($scope.deliveryTracking.currentLocationIndex < $scope.deliveryTracking.locations.length - 1) {
            $scope.deliveryTracking.currentLocationIndex++;
            $scope.deliveryTracking.currentLocation =
              $scope.deliveryTracking.locations[$scope.deliveryTracking.currentLocationIndex];
            $scope.deliveryTracking.remainingTime = 60;
          } else {
            $scope.deliveryTracking.isDelivered = true;
            $interval.cancel($scope.deliveryTracking.timer);
          }
        }
      }
    }, 1000);
  };

  // Check if order is being tracked
  $scope.isTracking = function (order) {
    return $scope.deliveryTracking.currentOrder &&
           $scope.deliveryTracking.currentOrder.id === order.id &&
           !$scope.deliveryTracking.isDelivered;
  };

  // Pause/Resume tracking
  $scope.togglePause = function () {
    $scope.deliveryTracking.isPaused = !$scope.deliveryTracking.isPaused;
  };

  // Stop tracking
  $scope.stopTracking = function () {
    if ($scope.deliveryTracking.timer) {
      $interval.cancel($scope.deliveryTracking.timer);
    }
    $scope.deliveryTracking.currentOrder = null;
  };

  // Format time mm:ss
  $scope.formatTime = function (seconds) {
    let m = Math.floor(seconds / 60);
    let s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  $scope.logout = function () {
    logoutUser();
    $window.location.href = "login.html";
  };
});
