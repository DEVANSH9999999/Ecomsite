function getCurrentUser() {
  return JSON.parse(localStorage.getItem('currentUser'));
}

// Utility: Save current user session
function setCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

// Utility: Get all users
function getAllUsers() {
  return JSON.parse(localStorage.getItem('users')) || [];
}

// Utility: Save all users
function setAllUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

// Utility: Get cart for user
function getUserCart(email) {
  return JSON.parse(localStorage.getItem('cart_' + email)) || [];
}

// Utility: Save cart for user
function setUserCart(email, cart) {
  localStorage.setItem('cart_' + email, JSON.stringify(cart));
}

// Utility: Get orders for user
function getUserOrders(email) {
  return JSON.parse(localStorage.getItem('orders_' + email)) || [];
}

// Utility: Save orders for user
function setUserOrders(email, orders) {
  localStorage.setItem('orders_' + email, JSON.stringify(orders));
}

// Utility: Get wishlist for user
function getUserWishlist(email) {
  return JSON.parse(localStorage.getItem('wishlist_' + email)) || [];
}

// Utility: Save wishlist for user
function setUserWishlist(email, wishlist) {
  localStorage.setItem('wishlist_' + email, JSON.stringify(wishlist));
}

// Utility: Get budget for user
function getUserBudget(email) {
  return JSON.parse(localStorage.getItem('budget_' + email)) || {};
}

// Utility: Save budget for user
function setUserBudget(email, budget) {
  localStorage.setItem('budget_' + email, JSON.stringify(budget));
}
