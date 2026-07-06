// 1. STATE MANAGEMENT & DOM ELEMENTS
let favorites = JSON.parse(localStorage.getItem('gamematch_favorites')) || [];
let renderTimeout; 

const dom = {
    navbar: document.getElementById('navbar'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileMenu: document.getElementById('mobile-menu'),
    featuredContainer: document.getElementById('featured-container'),
    catalogContainer: document.getElementById('catalog-container'),
    filterForm: document.getElementById('filter-form'),
    searchInput: document.getElementById('search-input'),
    genreFilter: document.getElementById('genre-filter'),
    platformFilter: document.getElementById('platform-filter'),
    priceFilter: document.getElementById('price-filter'),
    sortFilter: document.getElementById('sort-filter'),
    resetBtn: document.getElementById('reset-btn'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalContent: document.getElementById('modal-content'),
    toastContainer: document.getElementById('toast-container')
};

// 2. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    populateFilterOptions();
    renderFeaturedGames();
    applyFiltersAndRender();
    initEventListeners();
    initScrollAnimations(); 
});

// 3. NAVBAR LOGIC
function initNavbar() {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            dom.navbar.classList.add('bg-slate-900/90', 'backdrop-blur-md', 'shadow-xl', 'border-b', 'border-slate-800');
            dom.navbar.classList.remove('bg-transparent', 'py-4');
            dom.navbar.classList.add('py-3');
        } else {
            dom.navbar.classList.remove('bg-slate-900/90', 'backdrop-blur-md', 'shadow-xl', 'border-b', 'border-slate-800', 'py-3');
            dom.navbar.classList.add('bg-transparent', 'py-4');
        }
    });

    dom.mobileMenuBtn.addEventListener('click', () => {
        dom.mobileMenu.classList.toggle('hidden');
        const icon = dom.mobileMenuBtn.querySelector('i');
        icon.className = dom.mobileMenu.classList.contains('hidden') ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
    });

    dom.mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            dom.mobileMenu.classList.add('hidden');
            dom.mobileMenuBtn.querySelector('i').className = 'fa-solid fa-bars';
        });
    });
}

// 4. FILTER OPTIONS SETUP
function populateFilterOptions() {
    const genres = [...new Set(games.map(game => game.genre))].sort();
    const platforms = [...new Set(games.flatMap(game => game.platform.split(', ')))].sort();

    genres.forEach(genre => dom.genreFilter.innerHTML += `<option value="${genre}">${genre}</option>`);
    platforms.forEach(platform => dom.platformFilter.innerHTML += `<option value="${platform}">${platform}</option>`);
}

// 5. TEMPLATES (SKELETON & CARDS)
function createSkeletonCard() {
    return `
        <article class="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-lg h-full animate-pulse flex flex-col">
            <div class="aspect-[3/4] w-full bg-slate-800/80"></div>
            <div class="p-5 flex flex-col flex-grow">
                <div class="h-3 bg-slate-700/50 rounded w-1/4 mb-3"></div>
                <div class="h-5 bg-slate-700/50 rounded w-3/4 mb-4"></div>
                <div class="flex justify-between mb-4">
                    <div class="h-3 bg-slate-700/50 rounded w-1/4"></div>
                    <div class="h-3 bg-slate-700/50 rounded w-1/6"></div>
                </div>
                <div class="mt-auto pt-4 border-t border-slate-800/50 flex justify-between items-center">
                    <div class="h-5 bg-slate-700/50 rounded w-1/3"></div>
                    <div class="h-8 bg-slate-700/50 rounded-xl w-1/3"></div>
                </div>
            </div>
        </article>
    `;
}

function createGameCard(game, isFeaturedCard = false) {
    const isFav = favorites.includes(game.id);
    const favIconClass = isFav ? 'fa-solid fa-heart text-danger' : 'fa-regular fa-heart text-slate-400';
    const priceDisplay = game.price === 0 ? 'Free to Play' : `$${game.price}`;
    
    const platformIcons = game.platform.split(', ').map(p => {
        if (p.toLowerCase().includes('pc')) return '<i class="fa-brands fa-windows" title="PC"></i>';
        if (p.toLowerCase().includes('xbox')) return '<i class="fa-brands fa-xbox" title="Xbox"></i>';
        if (p.toLowerCase().includes('playstation') || p.toLowerCase().includes('multiplatform')) return '<i class="fa-brands fa-playstation" title="PlayStation"></i>';
        return '<i class="fa-solid fa-laptop" title="Other"></i>';
    }).join(' ');

    return `
        <article class="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg group hover:border-primary/50 hover:shadow-primary/10 transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1">
            <!-- Rasio diubah ke aspect-[4/5] -->
            <div class="relative aspect-[4/5] w-full overflow-hidden bg-slate-950">
                ${isFeaturedCard ? '<span class="absolute top-3 left-3 z-10 bg-gradient-to-r from-primary to-secondary text-[10px] font-bold px-2 py-1 rounded-full shadow-md">FEATURED</span>' : ''}
                <img src="${game.image}" alt="${game.title}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 group-hover:opacity-80 transition-all duration-500">
                
                <button onclick="toggleFavorite(${game.id}, event)" class="absolute top-3 right-3 z-10 w-8 h-8 bg-slate-950/70 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-slate-950 hover:scale-110 active:scale-95 transition-all shadow-lg border border-slate-800">
                    <i class="${favIconClass} transition-colors text-sm"></i>
                </button>
            </div>
            
            <!-- Padding dikecilkan jadi p-4 -->
            <div class="p-4 flex flex-col flex-grow relative overflow-hidden">
                <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">${game.genre}</span>
                <!-- Teks dikecilkan jadi text-base -->
                <h3 class="text-base font-bold text-white mb-2 line-clamp-1 group-hover:text-primary transition-colors">${game.title}</h3>
                
                <div class="flex justify-between items-center text-slate-400 text-xs mb-3">
                    <div class="flex items-center gap-2">${platformIcons}</div>
                    <div class="flex items-center gap-1 text-warning font-semibold">
                        <i class="fa-solid fa-star text-[10px]"></i> ${game.rating.toFixed(1)}
                    </div>
                </div>

                <div class="mt-auto pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <span class="font-bold text-white text-sm">${priceDisplay}</span>
                    <button onclick="openDetailModal(${game.id})" class="text-[11px] font-semibold bg-slate-800 hover:bg-primary text-slate-200 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700 hover:border-primary transition-all shadow-md active:scale-95">
                        View Detail
                    </button>
                </div>
            </div>
        </article>
    `;
}

// 6. CORE RENDERING ENGINE (WITH SKELETON LOADING)
function renderFeaturedGames() {
    dom.featuredContainer.innerHTML = Array(4).fill(createSkeletonCard()).join('');
    
    setTimeout(() => {
        const featuredList = games.filter(game => game.featured).slice(0, 4);
        dom.featuredContainer.innerHTML = featuredList.map(game => createGameCard(game, true)).join('');
    }, 600); // Simulasi delay 600ms
}

function applyFiltersAndRender() {
    dom.catalogContainer.innerHTML = Array(8).fill(createSkeletonCard()).join('');
    
    const searchQuery = dom.searchInput.value.toLowerCase().trim();
    const selectedGenre = dom.genreFilter.value;
    const selectedPlatform = dom.platformFilter.value;
    const selectedPrice = dom.priceFilter.value;
    const selectedSort = dom.sortFilter.value;

    clearTimeout(renderTimeout);
    
    renderTimeout = setTimeout(() => {
        let filtered = games.filter(game => {
            const matchesSearch = game.title.toLowerCase().includes(searchQuery);
            const matchesGenre = selectedGenre === 'all' || game.genre === selectedGenre;
            const matchesPlatform = selectedPlatform === 'all' || game.platform.includes(selectedPlatform);
            let matchesPrice = true;
            if (selectedPrice === 'free') matchesPrice = game.price === 0;
            if (selectedPrice === 'paid') matchesPrice = game.price > 0;

            return matchesSearch && matchesGenre && matchesPlatform && matchesPrice;
        });

        if (selectedSort === 'az') filtered.sort((a, b) => a.title.localeCompare(b.title));
        else if (selectedSort === 'za') filtered.sort((a, b) => b.title.localeCompare(a.title));
        else if (selectedSort === 'rating') filtered.sort((a, b) => b.rating - a.rating);

        if (filtered.length === 0) {
            dom.catalogContainer.innerHTML = `
                <div class="col-span-full text-center py-16 fade-in-section is-visible">
                    <div class="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg border border-slate-800">
                        <i class="fa-solid fa-ghost text-4xl text-slate-600"></i>
                    </div>
                    <h3 class="text-xl font-bold text-white mb-2">No Games Found</h3>
                    <p class="text-slate-400">Try adjusting your search or filters to find what you're looking for.</p>
                </div>
            `;
        } else {
            dom.catalogContainer.innerHTML = filtered.map(game => createGameCard(game, false)).join('');
        }
    }, 500); 
}

// 7. SCROLL ANIMATIONS (INTERSECTION OBSERVER)
function initScrollAnimations() {
    const animatedElements = document.querySelectorAll('section h2, section p, #about article, #contact a');
    
    animatedElements.forEach(el => el.classList.add('fade-in-section'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target); 
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    animatedElements.forEach(el => observer.observe(el));
}

// 8. EVENT LISTENERS
function initEventListeners() {
    dom.searchInput.addEventListener('input', applyFiltersAndRender);
    dom.genreFilter.addEventListener('change', applyFiltersAndRender);
    dom.platformFilter.addEventListener('change', applyFiltersAndRender);
    dom.priceFilter.addEventListener('change', applyFiltersAndRender);
    dom.sortFilter.addEventListener('change', applyFiltersAndRender);

    dom.resetBtn.addEventListener('click', () => {
        dom.filterForm.reset();
        applyFiltersAndRender();
        showToast('Filters have been reset', 'info');
    });

    dom.modalBackdrop.addEventListener('click', (e) => {
        if (e.target === dom.modalBackdrop) closeDetailModal();
    });
}

// 9. FAVORITE LOGIC
window.toggleFavorite = function(gameId, event) {
    if (event) event.stopPropagation(); 
    
    const index = favorites.indexOf(gameId);
    const game = games.find(g => g.id === gameId);

    if (index === -1) {
        favorites.push(gameId);
        showToast(`Added ${game.title} to Favorites`, 'success');
    } else {
        favorites.splice(index, 1);
        showToast(`Removed ${game.title} from Favorites`, 'danger');
    }

    localStorage.setItem('gamematch_favorites', JSON.stringify(favorites));
    
    // Update UI tanpa loading skeleton
    const gameCards = document.querySelectorAll(`button[onclick*="toggleFavorite(${gameId}"] i`);
    gameCards.forEach(icon => {
        if (index === -1) {
            icon.className = 'fa-solid fa-heart text-danger transition-colors';
        } else {
            icon.className = 'fa-regular fa-heart text-slate-400 transition-colors';
        }
    });
};

// 10. MODAL INTERACTION
window.openDetailModal = function(gameId) {
    const game = games.find(g => g.id === gameId);
    if (!game) return;

    const priceDisplay = game.price === 0 ? 'Free to Play' : `$${game.price}`;

    dom.modalContent.innerHTML = `
        <div class="relative aspect-[16/9] w-full bg-slate-950">
            <img src="${game.image}" alt="${game.title}" class="w-full h-full object-cover">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
            <button onclick="closeDetailModal()" class="absolute top-4 right-4 w-10 h-10 bg-slate-950/80 hover:bg-danger text-white rounded-full flex items-center justify-center border border-slate-700 transition-colors active:scale-90">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
        <div class="p-6 md:p-8">
            <div class="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
                <div>
                    <span class="text-xs font-bold text-primary uppercase tracking-widest">${game.genre}</span>
                    <h2 class="text-2xl md:text-4xl font-bold text-white mt-1">${game.title}</h2>
                    <p class="text-sm text-slate-400 mt-2">
                        Developer: <span class="text-slate-300 font-medium">${game.developer}</span> | 
                        Publisher: <span class="text-slate-300 font-medium">${game.publisher}</span>
                    </p>
                </div>
                <div class="text-left md:text-right flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto border-t md:border-t-0 pt-4 md:pt-0 border-slate-800">
                    <span class="text-2xl font-bold text-white">${priceDisplay}</span>
                    <span class="text-sm text-warning font-semibold flex items-center gap-1 mt-1">
                        <i class="fa-solid fa-star"></i> ${game.rating.toFixed(1)} / 5.0
                    </span>
                </div>
            </div>
            <div class="mb-8">
                <h4 class="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">Description</h4>
                <p class="text-slate-400 text-sm leading-relaxed">${game.description}</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-slate-950/50 border border-slate-800 rounded-xl">
                <div>
                    <h5 class="text-xs font-bold uppercase tracking-wider text-primary mb-3"><i class="fa-solid fa-microchip"></i> Minimum Requirements</h5>
                    <p class="text-xs text-slate-400 leading-relaxed">${game.minimumSpec}</p>
                </div>
                <div class="border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-6">
                    <h5 class="text-xs font-bold uppercase tracking-wider text-secondary mb-3"><i class="fa-solid fa-gauge-high"></i> Recommended Requirements</h5>
                    <p class="text-xs text-slate-400 leading-relaxed">${game.recommendedSpec}</p>
                </div>
            </div>
        </div>
    `;

    dom.modalBackdrop.classList.remove('hidden');
    setTimeout(() => {
        dom.modalBackdrop.classList.remove('opacity-0');
        dom.modalContent.classList.remove('scale-95');
    }, 10);
    
    document.body.classList.add('overflow-hidden');
};

window.closeDetailModal = function() {
    dom.modalBackdrop.classList.add('opacity-0');
    dom.modalContent.classList.add('scale-95');
    
    setTimeout(() => {
        dom.modalBackdrop.classList.add('hidden');
        document.body.classList.remove('overflow-hidden');
    }, 300);
};

// 11. TOAST NOTIFICATION
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    
    let bgType = 'bg-accent';
    let icon = 'fa-circle-check';
    if (type === 'danger') { bgType = 'bg-danger'; icon = 'fa-circle-xmark'; }
    if (type === 'info') { bgType = 'bg-primary'; icon = 'fa-circle-info'; }

    toast.className = `${bgType} text-white text-sm font-semibold px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 transition-all duration-300 transform translate-y-4 opacity-0 pointer-events-auto`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-lg"></i><span>${message}</span>`;

    dom.toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.remove('translate-y-4', 'opacity-0'), 10);
    setTimeout(() => {
        toast.classList.add('translate-y-2', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}