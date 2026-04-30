// ========================================
// ShopEase - Main Application JavaScript
// ========================================

// API Base URL
const API_BASE = 'https://dummyjson.com/products';

// State
let allProducts = [];
let filteredProducts = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentPage = 'home';

// ========================================
// Initialization
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    // Load theme preference
    loadTheme();
    
    // Update cart count
    updateCartCount();
    
    // Load products
    await loadProducts();
    
    // Setup event listeners
    setupEventListeners();
}

// ========================================
// Event Listeners
// ========================================

function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce(handleSearch, 300));
    
    // Sort select
    const sortSelect = document.getElementById('sortSelect');
    sortSelect.addEventListener('change', handleSort);
    
    // Category filter
    const categoryFilter = document.getElementById('categoryFilter');
    categoryFilter.addEventListener('change', handleCategoryFilter);
    
    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.addEventListener('click', toggleTheme);
}

// ========================================
// API Functions
// ========================================

async function loadProducts() {
    showLoading();
    
    try {
        const response = await fetch(`${API_BASE}?limit=0`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch products');
        }
        
        const data = await response.json();
        
        allProducts = data.products;
        filteredProducts = [...allProducts];
        
        // Populate category filter
        populateCategories();
        
        // Render products
        renderProducts(filteredProducts);
        
        hideLoading();
        hideError();
        
    } catch (error) {
        console.error('Error loading products:', error);
        showError(error.message);
    }
}

async function loadProductById(productId) {
    showLoading();
    
    try {
        const response = await fetch(`${API_BASE}/${productId}`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch product details');
        }
        
        const product = await response.json();
        
        hideLoading();
        return product;
        
    } catch (error) {
        console.error('Error loading product:', error);
        showError(error.message);
        return null;
    }
}

// ========================================
// Rendering Functions
// ========================================

function renderProducts(products) {
    const grid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        grid.innerHTML = '';
        showNoResults();
        return;
    }
    
    hideNoResults();
    grid.innerHTML = products.map(product => createProductCard(product)).join('');
}

function createProductCard(product) {
    const discountedPrice = (product.price * (1 - product.discountPercentage / 100)).toFixed(2);
    
    return `
        <article class="product-card" onclick="viewProduct(${product.id})">
            <div class="product-image">
                <img src="${product.thumbnail}" alt="${product.title}" loading="lazy">
                ${product.discountPercentage > 0 ? `
                    <span class="discount-badge">-${Math.round(product.discountPercentage)}%</span>
                ` : ''}
            </div>
            <div class="product-info">
                <p class="product-category">${product.category}</p>
                <h3 class="product-title">${product.title}</h3>
                <div class="product-price">
                    <span class="current-price">$${discountedPrice}</span>
                    ${product.discountPercentage > 0 ? `
                        <span class="original-price">$${product.price}</span>
                    ` : ''}
                </div>
                <div class="product-rating">
                    <svg class="star-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                    <span>${product.rating}</span>
                    <span>•</span>
                    <span>${product.stock} in stock</span>
                </div>
            </div>
        </article>
    `;
}

// ========================================
// Navigation
// ========================================

function navigateTo(page) {
    currentPage = page;
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
    });
    
    // Show selected page
    const targetPage = document.getElementById(`${page}Page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Scroll to top
    window.scrollTo(0, 0);
    
    // Load page-specific content
    if (page === 'cart') {
        renderCart();
    }
}

function viewProduct(productId) {
    navigateTo('product');
    loadProductDetails(productId);
}

async function loadProductDetails(productId) {
    const container = document.getElementById('productDetails');
    showLoading();
    
    try {
        const product = await loadProductById(productId);
        
        if (!product) {
            container.innerHTML = '<p>Product not found</p>';
            return;
        }
        
        const discountedPrice = (product.price * (1 - product.discountPercentage / 100)).toFixed(2);
        const stockStatus = getStockStatus(product.stock);
        
        container.innerHTML = `
            <div class="product-detail-image">
                <img src="${product.thumbnail}" alt="${product.title}">
            </div>
            <div class="product-detail-info">
                <p class="product-detail-category">${product.category}</p>
                <h1 class="product-detail-title">${product.title}</h1>
                <p class="product-detail-description">${product.description}</p>
                
                <div class="product-detail-meta">
                    <div class="meta-item">
                        <span class="meta-label">Rating</span>
                        <span class="meta-value">
                            <svg class="star-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                            </svg>
                            ${product.rating}
                        </span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Stock</span>
                        <span class="meta-value ${stockStatus.class}">${stockStatus.text}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Brand</span>
                        <span class="meta-value">${product.brand}</span>
                    </div>
                </div>
                
                <div class="product-detail-price">
                    <span class="detail-current-price">$${discountedPrice}</span>
                    ${product.discountPercentage > 0 ? `
                        <span class="detail-original-price">$${product.price}</span>
                        <span class="detail-discount">-${Math.round(product.discountPercentage)}%</span>
                    ` : ''}
                </div>
                
                <button class="add-to-cart-btn" onclick="addToCart(${product.id})" ${product.stock === 0 ? 'disabled' : ''}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="8" cy="21" r="1"></circle>
                        <circle cx="19" cy="21" r="1"></circle>
                        <path d="M2.05 2.05h2l2.5 12h10.5"></path>
                    </svg>
                    ${product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
            </div>
        `;
        
        hideLoading();
        
    } catch (error) {
        console.error('Error loading product details:', error);
        showError(error.message);
    }
}

function getStockStatus(stock) {
    if (stock === 0) {
        return { text: 'Out of Stock', class: 'out-of-stock' };
    } else if (stock < 10) {
        return { text: `Only ${stock} left!`, class: 'low-stock' };
    } else {
        return { text: 'In Stock', class: 'in-stock' };
    }
}

// ========================================
// Cart Functions
// ========================================

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    
    if (!product) return;
    
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        if (existingItem.quantity < product.stock) {
            existingItem.quantity++;
        } else {
            showToast('Maximum stock reached!');
            return;
        }
    } else {
        cart.push({
            id: product.id,
            title: product.title,
            thumbnail: product.thumbnail,
            price: product.price,
            discountPercentage: product.discountPercentage,
            quantity: 1,
            stock: product.stock
        });
    }
    
    saveCart();
    updateCartCount();
    showToast(`${product.title} added to cart!`);
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartCount();
    renderCart();
    showToast('Item removed from cart');
}

function updateQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    
    if (!item) return;
    
    const newQuantity = item.quantity + change;
    
    if (newQuantity < 1) {
        removeFromCart(productId);
        return;
    }
    
    if (newQuantity > item.stock) {
        showToast('Maximum stock reached!');
        return;
    }
    
    item.quantity = newQuantity;
    saveCart();
    updateCartCount();
    renderCart();
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCount = document.getElementById('cartCount');
    cartCount.textContent = count;
    cartCount.style.display = count > 0 ? 'flex' : 'none';
}

function renderCart() {
    const container = document.getElementById('cartContent');
    
    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="8" cy="21" r="1"></circle>
                    <circle cx="19" cy="21" r="1"></circle>
                    <path d="M2.05 2.05h2l2.5 12h10.5"></path>
                </svg>
                <h2>Your cart is empty</h2>
                <p>Add some products to get started</p>
                <button class="continue-shopping-btn" onclick="navigateTo('home')">Continue Shopping</button>
            </div>
        `;
        return;
    }
    
    const cartItems = cart.map(item => {
        const discountedPrice = (item.price * (1 - item.discountPercentage / 100)).toFixed(2);
        const itemTotal = (discountedPrice * item.quantity).toFixed(2);
        
        return `
            <div class="cart-item">
                <div class="cart-item-image">
                    <img src="${item.thumbnail}" alt="${item.title}">
                </div>
                <div class="cart-item-info">
                    <h3 class="cart-item-title">${item.title}</h3>
                    <p class="cart-item-category">${item.discountPercentage > 0 ? `$${discountedPrice} each` : `$${item.price} each`}</p>
                    <span class="cart-item-price">$${itemTotal}</span>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">−</button>
                    <span class="quantity-value">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                </div>
                <button class="remove-btn" onclick="removeFromCart(${item.id})" aria-label="Remove item">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M18 6 6 18"></path>
                        <path d="m6 6 12 12"></path>
                    </svg>
                </button>
            </div>
        `;
    }).join('');
    
    const summary = calculateCartSummary();
    
    container.innerHTML = `
        <div class="cart-items">
            ${cartItems}
        </div>
        <div class="cart-summary">
            <h2>Order Summary</h2>
            <div class="summary-row">
                <span>Subtotal</span>
                <span class="summary-value">$${summary.subtotal}</span>
            </div>
            <div class="summary-row">
                <span>Items</span>
                <span class="summary-value">${summary.itemCount}</span>
            </div>
            <div class="summary-row total">
                <span>Total</span>
                <span class="summary-value">$${summary.total}</span>
            </div>
            <button class="checkout-btn" onclick="checkout()">
                Proceed to Checkout
            </button>
        </div>
    `;
}

function calculateCartSummary() {
    let subtotal = 0;
    let itemCount = 0;
    
    cart.forEach(item => {
        const discountedPrice = item.price * (1 - item.discountPercentage / 100);
        subtotal += discountedPrice * item.quantity;
        itemCount += item.quantity;
    });
    
    return {
        subtotal: subtotal.toFixed(2),
        total: subtotal.toFixed(2),
        itemCount
    };
}

function checkout() {
    showToast('Checkout functionality coming soon!');
}

// ========================================
// Filter & Search Functions
// ========================================

function handleSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    
    if (searchTerm === '') {
        filteredProducts = [...allProducts];
    } else {
        filteredProducts = allProducts.filter(product =>
            product.title.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply category filter
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter.value !== 'all') {
        applyCategoryFilter(categoryFilter.value);
    }
    
    // Apply sort
    applySort();
    
    renderProducts(filteredProducts);
}

function handleSort(event) {
    applySort();
    renderProducts(filteredProducts);
}

function applySort() {
    const sortValue = document.getElementById('sortSelect').value;
    
    switch (sortValue) {
        case 'price-asc':
            filteredProducts.sort((a, b) => {
                const priceA = a.price * (1 - a.discountPercentage / 100);
                const priceB = b.price * (1 - b.discountPercentage / 100);
                return priceA - priceB;
            });
            break;
        case 'price-desc':
            filteredProducts.sort((a, b) => {
                const priceA = a.price * (1 - a.discountPercentage / 100);
                const priceB = b.price * (1 - b.discountPercentage / 100);
                return priceB - priceA;
            });
            break;
        default:
            // Reset to original order
            filteredProducts.sort((a, b) => a.id - b.id);
    }
}

function handleCategoryFilter(event) {
    applyCategoryFilter(event.target.value);
    renderProducts(filteredProducts);
}

function applyCategoryFilter(category) {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (category === 'all') {
        filteredProducts = searchTerm
            ? allProducts.filter(product =>
                product.title.toLowerCase().includes(searchTerm) ||
                product.description.toLowerCase().includes(searchTerm) ||
                product.category.toLowerCase().includes(searchTerm)
            )
            : [...allProducts];
    } else {
        filteredProducts = allProducts.filter(product => {
            const matchesCategory = product.category === category;
            const matchesSearch = searchTerm
                ? product.title.toLowerCase().includes(searchTerm) ||
                  product.description.toLowerCase().includes(searchTerm) ||
                  product.category.toLowerCase().includes(searchTerm)
                : true;
            return matchesCategory && matchesSearch;
        });
    }
    
    // Re-apply sort
    applySort();
}

function populateCategories() {
    const categories = [...new Set(allProducts.map(p => p.category))];
    const categoryFilter = document.getElementById('categoryFilter');
    
    const options = categories.map(category =>
        `<option value="${category}">${capitalizeFirst(category)}</option>`
    ).join('');
    
    categoryFilter.innerHTML = `
        <option value="all">All Categories</option>
        ${options}
    `;
}

// ========================================
// UI State Functions
// ========================================

function showLoading() {
    document.getElementById('loadingSpinner').style.display = 'flex';
    document.getElementById('productsGrid').style.display = 'none';
    document.getElementById('noResults').style.display = 'none';
    document.getElementById('errorMessage').style.display = 'none';
}

function hideLoading() {
    document.getElementById('loadingSpinner').style.display = 'none';
    document.getElementById('productsGrid').style.display = 'grid';
}

function showNoResults() {
    document.getElementById('noResults').style.display = 'flex';
    document.getElementById('productsGrid').style.display = 'none';
}

function hideNoResults() {
    document.getElementById('noResults').style.display = 'none';
}

function showError(message) {
    document.getElementById('errorText').textContent = message;
    document.getElementById('errorMessage').style.display = 'flex';
    document.getElementById('loadingSpinner').style.display = 'none';
    document.getElementById('productsGrid').style.display = 'none';
    document.getElementById('noResults').style.display = 'none';
}

function hideError() {
    document.getElementById('errorMessage').style.display = 'none';
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ========================================
// Theme Functions
// ========================================

function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}

// ========================================
// Utility Functions
// ========================================

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function capitalizeFirst(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}