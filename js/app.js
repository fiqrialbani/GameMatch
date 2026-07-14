let games = []; 
let favorites = JSON.parse(localStorage.getItem('gamematch_favorites')) || [];
let renderTimeout; 

// (Pagination)
let currentPage = 1;
const itemsPerPage = 20; 

const dom = {
    navbar: document.getElementById('navbar'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileMenu: document.getElementById('mobile-menu'),
    featuredContainer: document.getElementById('featured-container'),
    catalogContainer: document.getElementById('catalog-container'),
    paginationContainer: document.getElementById('pagination-container'), // Wadah Tombol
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

document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initScrollAnimations();
    initEventListeners();
    loadGamesFromAPI();
});

// 1. API
async function loadGamesFromAPI() {
    dom.featuredContainer.innerHTML = Array(5).fill(createSkeletonCard()).join('');
    dom.catalogContainer.innerHTML = Array(20).fill(createSkeletonCard()).join('');

    try {
        const apiKey = '79412c9f1ad8437fa08292aad55fe62f'; 
        
        const fetchPromises = [];
        for (let i = 1; i <= 5; i++) {
            fetchPromises.push(fetch(`https://api.rawg.io/api/games?key=${apiKey}&page_size=40&page=${i}`));
        }
        
        const responses = await Promise.all(fetchPromises);
        const jsonPromises = responses.map(res => res.json());
        const dataArray = await Promise.all(jsonPromises);
        
        const combinedGames = dataArray.flatMap(data => data.results);
        
        games = combinedGames.map((game, index) => {
            const platforms = game.parent_platforms ? game.parent_platforms.map(p => p.platform.name).join(', ') : 'PC';
            const genre = game.genres && game.genres.length > 0 ? game.genres[0].name : 'Action';
            const mockPrice = Math.random() > 0.4 ? 0 : parseFloat((Math.random() * 40 + 10).toFixed(2));

            return {
                id: game.id.toString(), 
                title: game.name,
                genre: genre,
                platform: platforms,
                developer: "Game Developer", 
                publisher: "Game Publisher",
                releaseYear: game.released ? game.released.substring(0, 4) : "202X",
                rating: game.rating, 
                price: mockPrice,
                description: `Discover ${game.name} on GameMatch! A highly rated ${genre} game available on ${platforms}. Experience stunning graphics and engaging gameplay.`,
                minimumSpec: "OS: Windows 10 64-bit\nProcessor: Intel Core i5 or equivalent\nMemory: 8 GB RAM\nGraphics: NVIDIA GeForce GTX 1060",
                recommendedSpec: "OS: Windows 10/11 64-bit\nProcessor: Intel Core i7 or equivalent\nMemory: 16 GB RAM\nGraphics: NVIDIA GeForce RTX 2060",
                image: game.background_image, 
                featured: index < 5 
            };
        });

        populateFilterOptions();
        renderFeaturedGames();
        applyFiltersAndRender();
        
    } catch (error) {
        console.error("Error:", error);
        dom.catalogContainer.innerHTML = `<div class="col-span-full text-center py-12"><i class="fa-solid fa-wifi text-5xl text-danger mb-4"></i><p>Gagal memuat game.</p></div>`;
    }
}

// 2. LOGIKA FILTER (SLICE)
function applyFiltersAndRender() {
    dom.catalogContainer.innerHTML = Array(itemsPerPage).fill(createSkeletonCard()).join('');
    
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

        const totalItems = filtered.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage);

        if (currentPage > totalPages) currentPage = totalPages || 1;

        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const paginatedGames = filtered.slice(startIndex, endIndex);

        if (paginatedGames.length === 0) {
            dom.catalogContainer.innerHTML = `<div class="col-span-full text-center py-16"><h3 class="text-xl font-bold">No Games Found</h3></div>`;
            dom.paginationContainer.innerHTML = ''; 
        } else {
            dom.catalogContainer.innerHTML = paginatedGames.map(game => createGameCard(game, false)).join('');
            renderPagination(totalPages); // Panggil fungsi pembuat tombol
        }
    }, 300); 
}

// 3. ANGKA PAGINATION
function renderPagination(totalPages) {
    if (totalPages <= 1) {
        dom.paginationContainer.innerHTML = '';
        return;
    }

    let html = '';

    // Tombol Previous (Kiri)
    html += `<button onclick="changePage(${currentPage - 1})" class="flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed" ${currentPage === 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>`;

    // Tombol Angka (1, 2, 3...)
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            const activeClass = currentPage === i ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700';
            html += `<button onclick="changePage(${i})" class="w-10 h-10 flex items-center justify-center rounded-lg border font-semibold transition-colors ${activeClass}">${i}</button>`;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            html += `<span class="w-10 h-10 flex items-center justify-center text-slate-500">...</span>`;
        }
    }

    // Tombol Next (Kanan)
    html += `<button onclick="changePage(${currentPage + 1})" class="flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed" ${currentPage === totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>`;

    dom.paginationContainer.innerHTML = html;
}

// 4. FUNGSI KLIK GANTI HALAMAN
window.changePage = function(page) {
    currentPage = page;
    applyFiltersAndRender();
    
    // Auto-scroll halus ke bagian atas katalog saat pindah halaman
    const catalogSection = document.getElementById('catalog');
    if(catalogSection) {
        catalogSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

function initNavbar() {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            dom.navbar.classList.add('bg-slate-900/90', 'backdrop-blur-md', 'shadow-xl', 'border-b', 'border-slate-800', 'py-3');
            dom.navbar.classList.remove('bg-transparent', 'py-4');
        } else {
            dom.navbar.classList.remove('bg-slate-900/90', 'backdrop-blur-md', 'shadow-xl', 'border-b', 'border-slate-800', 'py-3');
            dom.navbar.classList.add('bg-transparent', 'py-4');
        }
    });
    dom.mobileMenuBtn.addEventListener('click', () => {
        dom.mobileMenu.classList.toggle('hidden');
        dom.mobileMenuBtn.querySelector('i').className = dom.mobileMenu.classList.contains('hidden') ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
    });
}

function populateFilterOptions() {
    const genres = [...new Set(games.map(game => game.genre))].sort();
    dom.genreFilter.innerHTML = '<option value="all">All Genres</option>';
    genres.forEach(genre => dom.genreFilter.innerHTML += `<option value="${genre}">${genre}</option>`);
    
    const platforms = [...new Set(games.flatMap(game => game.platform.split(', ')))].sort();
    dom.platformFilter.innerHTML = '<option value="all">All Platforms</option>';
    platforms.forEach(platform => dom.platformFilter.innerHTML += `<option value="${platform}">${platform}</option>`);
}

function createSkeletonCard() {
    return `<article class="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-lg h-full animate-pulse flex flex-col"><div class="aspect-video w-full bg-slate-800/80"></div><div class="p-4 flex flex-col flex-grow"><div class="h-3 bg-slate-700/50 rounded w-1/4 mb-3"></div><div class="h-4 bg-slate-700/50 rounded w-3/4 mb-4"></div><div class="mt-auto pt-3 border-t border-slate-800/50 flex justify-between items-center"><div class="h-4 bg-slate-700/50 rounded w-1/3"></div><div class="h-7 bg-slate-700/50 rounded-lg w-1/3"></div></div></div></article>`;
}

function createGameCard(game, isFeaturedCard = false) {
    const isFav = favorites.includes(game.id);
    const favIconClass = isFav ? 'fa-solid fa-heart text-danger' : 'fa-regular fa-heart text-slate-400';
    const priceDisplay = game.price === 0 ? 'Free to Play' : `$${game.price}`;
    
    const platformIcons = game.platform.split(', ').map(p => {
        const pLower = p.toLowerCase();
        if (pLower.includes('pc')) return '<i class="fa-brands fa-windows" title="PC"></i>';
        if (pLower.includes('xbox')) return '<i class="fa-brands fa-xbox" title="Xbox"></i>';
        if (pLower.includes('playstation')) return '<i class="fa-brands fa-playstation" title="PlayStation"></i>';
        if (pLower.includes('nintendo')) return '<i class="fa-solid fa-gamepad" title="Nintendo"></i>';
        if (pLower.includes('ios') || pLower.includes('apple') || pLower.includes('mac')) return '<i class="fa-brands fa-apple" title="Apple"></i>';
        if (pLower.includes('android')) return '<i class="fa-brands fa-android" title="Android"></i>';
        return '<i class="fa-solid fa-laptop" title="Other"></i>';
    }).join(' ');

    return `
        <article class="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg group hover:border-primary/50 hover:shadow-primary/10 transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1">
            <div class="relative aspect-video w-full overflow-hidden bg-slate-950">
                ${isFeaturedCard ? '<span class="absolute top-2 left-2 z-10 bg-gradient-to-r from-primary to-secondary text-[9px] font-bold px-2 py-1 rounded-full shadow-md">FEATURED</span>' : ''}
                <img src="${game.image}" alt="${game.title}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 group-hover:opacity-80 transition-all duration-500">
                <button onclick="toggleFavorite('${game.id}', event)" class="absolute top-2 right-2 z-10 w-7 h-7 bg-slate-950/70 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-slate-950 hover:scale-110 active:scale-95 transition-all shadow-lg border border-slate-800">
                    <i class="${favIconClass} transition-colors text-[10px]"></i>
                </button>
            </div>
            <div class="p-3.5 flex flex-col flex-grow relative overflow-hidden">
                <span class="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-1">${game.genre}</span>
                <h3 class="text-sm font-bold text-white mb-2 line-clamp-1 group-hover:text-primary transition-colors">${game.title}</h3>
                <div class="flex justify-between items-center text-slate-400 text-[10px] mb-3">
                    <div class="flex items-center gap-1.5">${platformIcons}</div>
                    <div class="flex items-center gap-1 text-warning font-semibold"><i class="fa-solid fa-star text-[9px]"></i> ${game.rating.toFixed(1)}</div>
                </div>
                <div class="mt-auto pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
                    <span class="font-bold text-white text-xs">${priceDisplay}</span>
                    <button onclick="openDetailModal('${game.id}')" class="text-[10px] font-semibold bg-slate-800 hover:bg-primary text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-primary transition-all shadow-md active:scale-95">View Detail</button>
                </div>
            </div>
        </article>
    `;
}

function renderFeaturedGames() {
    const featuredList = games.filter(game => game.featured).slice(0, 5);
    dom.featuredContainer.innerHTML = featuredList.map(game => createGameCard(game, true)).join('');
}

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

function initEventListeners() {
    const resetPageAndFilter = () => { currentPage = 1; applyFiltersAndRender(); };
    dom.searchInput.addEventListener('input', resetPageAndFilter);
    dom.genreFilter.addEventListener('change', resetPageAndFilter);
    dom.platformFilter.addEventListener('change', resetPageAndFilter);
    dom.priceFilter.addEventListener('change', resetPageAndFilter);
    dom.sortFilter.addEventListener('change', resetPageAndFilter);

    dom.resetBtn.addEventListener('click', () => {
        dom.filterForm.reset();
        resetPageAndFilter();
        showToast('Filters have been reset', 'info');
    });

    dom.modalBackdrop.addEventListener('click', (e) => {
        if (e.target === dom.modalBackdrop) closeDetailModal();
    });
}

window.toggleFavorite = function(gameId, event) {
    if (event) event.stopPropagation(); 
    const index = favorites.indexOf(gameId);
    const game = games.find(g => String(g.id) === String(gameId));

    if (index === -1) {
        favorites.push(gameId);
        showToast(`Added ${game.title} to Favorites`, 'success');
    } else {
        favorites.splice(index, 1);
        showToast(`Removed ${game.title} from Favorites`, 'danger');
    }
    localStorage.setItem('gamematch_favorites', JSON.stringify(favorites));
    
    const gameCards = document.querySelectorAll(`button[onclick*="toggleFavorite('${gameId}'"] i`);
    gameCards.forEach(icon => {
        icon.className = index === -1 ? 'fa-solid fa-heart text-danger transition-colors text-[10px]' : 'fa-regular fa-heart text-slate-400 transition-colors text-[10px]';
    });
};

window.openDetailModal = function(gameId) {
    const game = games.find(g => String(g.id) === String(gameId));
    if (!game) return;
    const priceDisplay = game.price === 0 ? 'Free to Play' : `$${game.price}`;

    dom.modalContent.innerHTML = `
        <div class="relative aspect-video w-full bg-slate-950">
            <img src="${game.image}" alt="${game.title}" class="w-full h-full object-cover">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
            <button onclick="closeDetailModal()" class="absolute top-4 right-4 w-10 h-10 bg-slate-950/80 hover:bg-danger text-white rounded-full flex items-center justify-center border border-slate-700 transition-colors active:scale-90 z-20">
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

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    let bgType = 'bg-accent'; let icon = 'fa-circle-check';
    if (type === 'danger') { bgType = 'bg-danger'; icon = 'fa-circle-xmark'; }
    if (type === 'info') { bgType = 'bg-primary'; icon = 'fa-circle-info'; }

    toast.className = `${bgType} text-white text-sm font-semibold px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 transition-all duration-300 transform translate-y-4 opacity-0 pointer-events-auto z-50`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-lg"></i><span>${message}</span>`;

    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.classList.remove('translate-y-4', 'opacity-0'), 10);
    setTimeout(() => { toast.classList.add('translate-y-2', 'opacity-0'); setTimeout(() => toast.remove(), 300); }, 3000);
}