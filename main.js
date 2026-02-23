// Données globales
let produitsData = [];
let panier = [];

// Fonction pour ajuster les couleurs
function adjustColor(hex, percent) {
    if (!hex || !hex.startsWith('#')) return '#ff8c5a';
    let R = parseInt(hex.substring(1,3), 16);
    let G = parseInt(hex.substring(3,5), 16);
    let B = parseInt(hex.substring(5,7), 16);
    R = Math.min(255, Math.max(0, R + percent));
    G = Math.min(255, Math.max(0, G + percent));
    B = Math.min(255, Math.max(0, B + percent));
    return `#${(R < 16 ? '0' : '') + R.toString(16)}${(G < 16 ? '0' : '') + G.toString(16)}${(B < 16 ? '0' : '') + B.toString(16)}`;
}

// Charger les données depuis le fichier JSON
async function chargerDonnees() {
    try {
        console.log('🔄 Chargement de produits.json...');
        const response = await fetch('produits.json');
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} - ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('✅ Données chargées avec succès:', data);
        return data;
    } catch (error) {
        console.error('❌ Erreur critique de chargement:', error);
        showToast('❌ Erreur de chargement des données');
        throw error; // Propager l'erreur pour arrêter l'initialisation
    }
}

// Afficher les catégories
function afficherCategories(categories) {
    const categoriesNav = document.getElementById('categoriesNav');
    const categoriesGrid = document.getElementById('categoriesGrid');
    
    if (!categoriesNav || !categoriesGrid) {
        console.error('❌ Éléments de catégories non trouvés dans le DOM');
        return;
    }
    
    categoriesNav.innerHTML = '';
    categoriesGrid.innerHTML = '';
    
    categories.forEach(categorie => {
        // Navigation
        const navLink = document.createElement('a');
        navLink.href = '#';
        navLink.className = 'category-link';
        navLink.textContent = categorie.nom;
        navLink.addEventListener('click', (e) => {
            e.preventDefault();
            filtrerParCategorie(categorie.id);
        });
        categoriesNav.appendChild(navLink);
        
        // Grid
        const card = document.createElement('div');
        card.className = 'category-card';
        card.innerHTML = `
            <div class="category-icon">${categorie.icone}</div>
            <h3>${categorie.nom}</h3>
            <p>Voir les produits</p>
        `;
        card.addEventListener('click', () => filtrerParCategorie(categorie.id));
        categoriesGrid.appendChild(card);
    });
    
    console.log(`✅ ${categories.length} catégories affichées`);
}

// Afficher les produits
function afficherProduits(produits, containerId = 'productsContainer', filtreCategorie = null) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error(`❌ Container ${containerId} non trouvé`);
        return;
    }
    
    container.innerHTML = '';
    
    const produitsFiltres = filtreCategorie 
        ? produits.filter(p => p.categorie === filtreCategorie)
        : produits;
    
    if (produitsFiltres.length === 0) {
        container.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 2rem; color: #999;">Aucun produit trouvé</p>';
        return;
    }
    
    produitsFiltres.forEach(produit => {
        const card = document.createElement('div');
        card.className = 'product-card';
        
        const imageStyle = `background: linear-gradient(135deg, ${produit.couleur || '#ff6b35'}, ${produit.couleur ? adjustColor(produit.couleur, 40) : '#ff8c5a'});`;
        
        card.innerHTML = `
            ${produit.badge ? `<span class="product-badge">${produit.badge}</span>` : ''}
            <div class="product-image" style="${imageStyle} display: flex; align-items: center; justify-content: center; font-size: 5rem;">
                ${produit.image}
            </div>
            <div class="product-info">
                <h3 class="product-title">${produit.nom}</h3>
                <span class="product-category">${getCategorieNom(produit.categorie)}</span>
                <div class="product-price">
                    <span class="current-price">${produit.prix.toFixed(2)} €</span>
                    ${produit.ancienPrix ? `<span class="old-price">${produit.ancienPrix.toFixed(2)} €</span>` : ''}
                </div>
                <p class="product-description">${produit.description}</p>
                <button class="add-to-cart" onclick="ajouterAuPanier(${produit.id})">
                    <i class="fas fa-shopping-cart"></i>
                    Ajouter au panier
                </button>
            </div>
        `;
        container.appendChild(card);
    });
    
    console.log(`✅ ${produitsFiltres.length} produits affichés dans ${containerId}`);
}

// Afficher flash sale
function afficherFlashSale(produits) {
    const container = document.getElementById('flashSaleContainer');
    if (!container) return;
    
    const flashProduits = produits.filter(p => p.flashSale);
    if (flashProduits.length > 0) {
        afficherProduits(flashProduits, 'flashSaleContainer');
    }
}

// Gestion du panier
function ajouterAuPanier(produitId) {
    const produit = produitsData.find(p => p.id === produitId);
    if (!produit) {
        console.error(`❌ Produit ${produitId} non trouvé`);
        return;
    }
    
    const existingItem = panier.find(item => item.id === produitId);
    
    if (existingItem) {
        existingItem.quantite += 1;
    } else {
        panier.push({ ...produit, quantite: 1 });
    }
    
    mettreAJourPanier();
    showToast('✅ Produit ajouté au panier !');
}

function retirerDuPanier(produitId) {
    panier = panier.filter(item => item.id !== produitId);
    mettreAJourPanier();
    showToast('🗑️ Produit retiré du panier');
}

function modifierQuantite(produitId, changement) {
    const item = panier.find(item => item.id === produitId);
    if (item) {
        item.quantite += changement;
        if (item.quantite <= 0) {
            retirerDuPanier(produitId);
        } else {
            mettreAJourPanier();
        }
    }
}

function mettreAJourPanier() {
    const cartCount = document.getElementById('cartCount');
    if (cartCount) {
        const totalItems = panier.reduce((sum, item) => sum + item.quantite, 0);
        cartCount.textContent = totalItems;
    }
    
    afficherPanier();
    localStorage.setItem('panier', JSON.stringify(panier));
}

function afficherPanier() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (!cartItems || !cartTotal) return;
    
    if (panier.length === 0) {
        cartItems.innerHTML = '<div style="text-align: center; color: #999; padding: 2rem;"><i class="fas fa-shopping-cart" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;"></i><p>Votre panier est vide</p></div>';
        cartTotal.textContent = '0.00 €';
        return;
    }
    
    let total = 0;
    cartItems.innerHTML = '';
    
    panier.forEach(item => {
        total += item.prix * item.quantite;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        
        const imageStyle = `background: linear-gradient(135deg, ${item.couleur || '#ff6b35'}, ${item.couleur ? adjustColor(item.couleur, 40) : '#ff8c5a'});`;
        
        cartItem.innerHTML = `
            <div class="cart-item-image" style="${imageStyle} display: flex; align-items: center; justify-content: center; font-size: 2.5rem;">
                ${item.image}
            </div>
            <div class="cart-item-details">
                <h4 class="cart-item-title">${item.nom}</h4>
                <div class="cart-item-price">${item.prix.toFixed(2)} €</div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="modifierQuantite(${item.id}, -1)">-</button>
                    <span>${item.quantite}</span>
                    <button class="quantity-btn" onclick="modifierQuantite(${item.id}, 1)">+</button>
                    <button class="remove-item" onclick="retirerDuPanier(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        cartItems.appendChild(cartItem);
    });
    
    cartTotal.textContent = `${total.toFixed(2)} €`;
}

// Filtrer par catégorie
function filtrerParCategorie(categorieId) {
    afficherProduits(produitsData, 'productsContainer', categorieId);
    
    const featuredProducts = document.querySelector('.featured-products');
    if (featuredProducts) {
        featuredProducts.scrollIntoView({ behavior: 'smooth' });
    }
    
    showToast(`🔍 Filtre: ${getCategorieNom(categorieId)}`);
}

// Obtenir nom catégorie
function getCategorieNom(categorieId) {
    const categories = {
        'electronique': 'Électronique',
        'mode': 'Mode',
        'maison': 'Maison',
        'beaute': 'Beauté',
        'sport': 'Sport',
        'jouets': 'Jouets'
    };
    return categories[categorieId] || categorieId;
}

// Toast notification
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    if (!toast || !toastMessage) return;
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Toggle panier
function toggleCart() {
    const sidebar = document.getElementById('cartSidebar');
    const overlay = document.getElementById('overlay');
    
    if (!sidebar || !overlay) return;
    
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
    document.body.style.overflow = sidebar.classList.contains('open') ? 'hidden' : 'auto';
}

// Countdown
function startCountdown() {
    const timeBoxes = document.querySelectorAll('.countdown .time-box');
    if (timeBoxes.length < 3) return;
    
    const hours = timeBoxes[0];
    const minutes = timeBoxes[1];
    const seconds = timeBoxes[2];
    
    let h = 24, m = 60, s = 60;
    
    setInterval(() => {
        if (s > 0) {
            s--;
        } else {
            s = 59;
            if (m > 0) {
                m--;
            } else {
                m = 59;
                if (h > 0) {
                    h--;
                } else {
                    h = 24;
                }
            }
        }
        
        hours.textContent = h.toString().padStart(2, '0');
        minutes.textContent = m.toString().padStart(2, '0');
        seconds.textContent = s.toString().padStart(2, '0');
    }, 1000);
}

// Recherche
function setupSearch() {
    const searchInput = document.querySelector('.search-bar input');
    const searchButton = document.querySelector('.search-bar button');
    
    if (!searchInput || !searchButton) return;
    
    function searchProducts() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        
        if (searchTerm.length === 0) {
            afficherProduits(produitsData, 'productsContainer');
            return;
        }
        
        if (searchTerm.length < 2) {
            showToast('🔍 Entrez au moins 2 caractères');
            return;
        }
        
        const filtered = produitsData.filter(produit => 
            produit.nom.toLowerCase().includes(searchTerm) ||
            produit.description.toLowerCase().includes(searchTerm)
        );
        
        afficherProduits(filtered, 'productsContainer');
        showToast(filtered.length > 0 ? `🔍 ${filtered.length} produit(s) trouvé(s)` : '😕 Aucun produit trouvé');
    }
    
    searchButton.addEventListener('click', searchProducts);
    searchInput.addEventListener('keyup', (e) => e.key === 'Enter' && searchProducts());
}

// Vérifier le chemin du fichier JSON
function verifierCheminJSON() {
    console.log('📍 Chemin actuel:', window.location.pathname);
    console.log('📍 Base URL:', window.location.origin);
    console.log('📍 Fichier JSON attendu:', window.location.origin + '/produits.json');
}

// Initialisation
async function init() {
    console.log('🚀 Initialisation de l\'application...');
    console.log('📁 Structure des fichiers:');
    verifierCheminJSON();
    
    // Vérifier que les éléments existent
    const requiredElements = ['categoriesNav', 'categoriesGrid', 'productsContainer', 'flashSaleContainer', 'cartIcon', 'cartSidebar', 'overlay'];
    const missing = requiredElements.filter(id => !document.getElementById(id));
    
    if (missing.length > 0) {
        console.error('❌ Éléments manquants dans le DOM:', missing);
        showToast('❌ Erreur: éléments HTML manquants');
        return;
    }
    
    console.log('✅ Tous les éléments DOM sont présents');
    showToast('🔄 Chargement des produits...');
    
    try {
        const data = await chargerDonnees();
        
        if (!data) {
            throw new Error('Données vides ou invalides');
        }
        
        if (!data.categories || !data.produits) {
            throw new Error('Structure JSON invalide: catégories ou produits manquants');
        }
        
        console.log('📊 Données reçues:', {
            categories: data.categories.length,
            produits: data.produits.length
        });
        
        produitsData = data.produits;
        
        // Afficher les données
        afficherCategories(data.categories);
        afficherProduits(data.produits);
        afficherFlashSale(data.produits);
        
        // Panier localStorage
        try {
            const savedPanier = localStorage.getItem('panier');
            if (savedPanier) {
                panier = JSON.parse(savedPanier);
                mettreAJourPanier();
                console.log('🛒 Panier restauré:', panier.length, 'articles');
            }
        } catch (e) {
            console.error('❌ Erreur lors du chargement du panier:', e);
        }
        
        // Événements
        document.getElementById('cartIcon').addEventListener('click', toggleCart);
        document.getElementById('closeCart').addEventListener('click', toggleCart);
        document.getElementById('overlay').addEventListener('click', toggleCart);
        
        const shopNowBtn = document.querySelector('.shop-now-btn');
        if (shopNowBtn) {
            shopNowBtn.addEventListener('click', () => {
                document.querySelector('.featured-products')?.scrollIntoView({ behavior: 'smooth' });
            });
        }
        
        setupSearch();
        startCountdown();
        
        console.log('✅ Application initialisée avec succès !');
        showToast('✨ Bienvenue sur TemuStyle !');
        
    } catch (error) {
        console.error('❌ Erreur fatale:', error);
        showToast('❌ Impossible de charger les données');
        
        // Afficher un message d'erreur dans les containers
        const containers = ['productsContainer', 'flashSaleContainer'];
        containers.forEach(id => {
            const container = document.getElementById(id);
            if (container) {
                container.innerHTML = `
                    <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ff6b35; margin-bottom: 1rem;"></i>
                        <h3 style="color: #333;">Erreur de chargement</h3>
                        <p style="color: #666;">Impossible de charger les produits. Vérifiez que le fichier produits.json est présent.</p>
                        <p style="color: #999; font-size: 0.9rem; margin-top: 1rem;">Chemin: ${window.location.pathname}</p>
                    </div>
                `;
            }
        });
    }
}

// Escape pour fermer le panier
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const sidebar = document.getElementById('cartSidebar');
        if (sidebar?.classList.contains('open')) toggleCart();
    }
});

// Exposer les fonctions globales
window.ajouterAuPanier = ajouterAuPanier;
window.retirerDuPanier = retirerDuPanier;
window.modifierQuantite = modifierQuantite;
window.toggleCart = toggleCart;

// Démarrer
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}