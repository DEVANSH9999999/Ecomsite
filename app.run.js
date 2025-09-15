app.run(function($rootScope, $window) {
  $rootScope.logout = function() {
    localStorage.removeItem('currentUser');
    $window.location.href = 'login.html';
  };
});