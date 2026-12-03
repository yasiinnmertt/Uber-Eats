const API_URL = "https://dummyjson.com/recipes?limit=20";
const FAVORITES_KEY = "ubereats_favorites";

const productList = document.getElementById("productList");
const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const sortSelect = document.getElementById("sortSelect");
const favFilterBtn = document.getElementById("favFilterBtn");
const message = document.getElementById("message");
const refreshBtn = document.getElementById("refreshBtn");

const detailView = document.getElementById("detailView");
const productDetail = document.getElementById("productDetail");
const backBtn = document.getElementById("backBtn");

const connectionStatus = document.getElementById("connectionStatus");
const installBtn = document.getElementById("installBtn");
const themeBtn = document.getElementById("themeBtn");

let products = [];
let favoriteIds = loadFavorites();
let showOnlyFavorites = false;
let deferredPrompt = null;

// Mutfak kategorileri ve yemek isimleri için Türkçe karşılıklar
const CUISINE_TR = {
    Italian: "İtalyan Mutfağı",
    Asian: "Asya Mutfağı",
    American: "Amerikan Mutfağı",
    Mexican: "Meksika Mutfağı",
    Mediterranean: "Akdeniz Mutfağı",
    Pakistani: "Pakistan Mutfağı",
    Japanese: "Japon Mutfağı",
    Moroccan: "Fas Mutfağı",
    Korean: "Kore Mutfağı",
    Greek: "Yunan Mutfağı",
    Thai: "Tayland Mutfağı",
    Indian: "Hint Mutfağı",
    Turkish: "Türk Mutfağı",
    Smoothie: "İçecek & Smoothie",
    Russian: "Rus Mutfağı",
    Lebanese: "Lübnan Mutfağı",
    Brazilian: "Brezilya Mutfağı"
};

const RECIPE_TITLE_TR = {
    1: "Klasik Margherita Pizza",
    2: "Vejetaryen Tavada Sebze Sote",
    3: "Çikolata Parçacıklı Kurabiye",
    4: "Tavuklu Alfredo Makarna",
    5: "Mango Salsa Soslu Balık Taco",
    6: "Kinoalı Akdeniz Salatası",
    7: "Domates Fesleğenli Bruschetta",
    8: "Dana Etli Brokoli Sote",
    9: "Tavuklu Kırmızı Köri",
    10: "Karidesli Sarımsaklı Scampi",
    11: "Tavuk Biryani Pilavı",
    12: "Tavuklu Karahi",
    13: "Dana Etli Keema",
    14: "Japon Usulü Ramen",
    15: "Fas Usulü Nohutlu Tajin",
    16: "Kore Usulü Bibimbap",
    17: "Fas Usulü Kuskus Salatası",
    18: "Kore Usulü Tavuk Kanat",
    19: "Yunan Salatası",
    20: "Tayland Usulü Fıstıklı Tavuk"
};

function translateCuisine(cuisine) {
    return CUISINE_TR[cuisine] || cuisine;
}

// API'den gelen tarif verilerini Uber Eats menü formatına dönüştürme
function mapRecipesToMenu(recipesArray) {
    return recipesArray.map(function (recipe) {
        const totalMinutes = (recipe.prepTimeMinutes || 10) + (recipe.cookTimeMinutes || 15);
        const calculatedPrice = Number(((recipe.caloriesPerServing || 300) * 0.45 + 85).toFixed(2));

        return {
            id: recipe.id,
            title: RECIPE_TITLE_TR[recipe.id] || recipe.name,
            category: recipe.cuisine,
            categoryLabel: translateCuisine(recipe.cuisine),
            price: calculatedPrice,
            prepTime: totalMinutes,
            calories: recipe.caloriesPerServing,
            difficulty: recipe.difficulty,
            rating: recipe.rating,
            reviewCount: recipe.reviewCount,
            thumbnail: recipe.image,
            ingredients: recipe.ingredients || [],
            instructions: recipe.instructions || []
        };
    });
}

// Favorileri localStorage'dan okuma ve kaydetme
function loadFavorites() {
    try {
        const saved = localStorage.getItem(FAVORITES_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error("Favoriler okunamadı:", error);
        return [];
    }
}

function saveFavorites() {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
}

function toggleFavorite(productId) {
    if (favoriteIds.includes(productId)) {
        favoriteIds = favoriteIds.filter(function (id) {
            return id !== productId;
        });
    } else {
        favoriteIds.push(productId);
    }

    saveFavorites();
    applyFiltersAndSort();
}

// API'den menülerin çekilmesi
async function fetchProducts() {
    message.textContent = "Menüler yükleniyor...";
    refreshBtn.disabled = true;

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("API bağlantı hatası");
        }

        const data = await response.json();
        products = mapRecipesToMenu(data.recipes);

        populateCategories(products);
        applyFiltersAndSort();
    } catch (error) {
        console.error(error);
        message.textContent = "Menüler yüklenemedi. İnternet bağlantınızı kontrol ediniz.";
    } finally {
        refreshBtn.disabled = false;
    }
}

// Benzersiz mutfak kategorilerini seçim kutusuna ekleme
function populateCategories(productArray) {
    const categories = [...new Set(productArray.map(function (product) {
        return product.category;
    }))];

    categorySelect.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "Tüm Mutfaklar";
    categorySelect.appendChild(allOption);

    categories.forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = translateCuisine(category);
        categorySelect.appendChild(option);
    });
}

// Arama, kategori, favori filtresi ve fiyata göre sıralama
function applyFiltersAndSort() {
    const searchText = searchInput.value
        .trim()
        .toLocaleLowerCase("tr-TR");
    const selectedCategory = categorySelect.value;
    const sortOrder = sortSelect.value;

    const filteredProducts = products.filter(function (product) {
        const matchesSearch =
            product.title.toLocaleLowerCase("tr-TR").includes(searchText) ||
            product.categoryLabel.toLocaleLowerCase("tr-TR").includes(searchText);
        const matchesCategory =
            selectedCategory === "all" || product.category === selectedCategory;
        const matchesFavorite =
            !showOnlyFavorites || favoriteIds.includes(product.id);

        return matchesSearch && matchesCategory && matchesFavorite;
    });

    const sortedProducts = [...filteredProducts];

    if (sortOrder === "price-asc") {
        sortedProducts.sort(function (a, b) {
            return a.price - b.price;
        });
    } else if (sortOrder === "price-desc") {
        sortedProducts.sort(function (a, b) {
            return b.price - a.price;
        });
    }

    message.textContent = `${sortedProducts.length} menü listeleniyor.`;
    renderProducts(sortedProducts);
}

// Yemek kartlarının dinamik oluşturulması
function renderProducts(productArray) {
    productList.replaceChildren();

    if (productArray.length === 0) {
        message.textContent = showOnlyFavorites
            ? "Henüz favori yemek eklemediniz."
            : "Aramanıza uygun menü bulunamadı.";
        return;
    }

    productArray.forEach(function (product) {
        const isFav = favoriteIds.includes(product.id);

        const card = document.createElement("article");
        card.className = "product-card";

        const imageWrap = document.createElement("div");
        imageWrap.className = "card-image-wrap";

        const image = document.createElement("img");
        image.src = product.thumbnail;
        image.alt = product.title;

        const prepBadge = document.createElement("span");
        prepBadge.className = "prep-badge";
        prepBadge.textContent = `${product.prepTime} dk`;

        const ratingBadge = document.createElement("span");
        ratingBadge.className = "rating-badge";
        ratingBadge.textContent = `★ ${product.rating}`;

        imageWrap.append(image, prepBadge, ratingBadge);

        const cardBody = document.createElement("div");
        cardBody.className = "card-body";

        const title = document.createElement("h3");
        title.textContent = product.title;

        const category = document.createElement("span");
        category.className = "category";
        category.textContent = `${product.categoryLabel} • ${product.calories} kcal`;

        const price = document.createElement("p");
        price.className = "price";
        price.textContent = `₺${product.price.toFixed(2)}`;

        const actions = document.createElement("div");
        actions.className = "card-actions";

        const detailBtn = document.createElement("button");
        detailBtn.className = "detail-btn";
        detailBtn.textContent = "Menüyü İncele";
        detailBtn.addEventListener("click", function () {
            showProductDetail(product.id);
        });

        const favBtn = document.createElement("button");
        favBtn.className = isFav ? "fav-btn is-favorite" : "fav-btn";
        favBtn.textContent = isFav ? "♥" : "♡";
        favBtn.setAttribute(
            "aria-label",
            isFav ? "Favorilerden çıkar" : "Favorilere ekle"
        );
        favBtn.title = isFav ? "Favorilerden çıkar" : "Favorilere ekle";
        favBtn.addEventListener("click", function () {
            toggleFavorite(product.id);
        });

        actions.append(detailBtn, favBtn);
        cardBody.append(title, category, price, actions);
        card.append(imageWrap, cardBody);
        productList.appendChild(card);
    });
}

// Filtre ve sıralama olay dinleyicileri
searchInput.addEventListener("input", applyFiltersAndSort);
categorySelect.addEventListener("change", applyFiltersAndSort);
sortSelect.addEventListener("change", applyFiltersAndSort);

favFilterBtn.addEventListener("click", function () {
    showOnlyFavorites = !showOnlyFavorites;
    favFilterBtn.classList.toggle("active", showOnlyFavorites);
    favFilterBtn.setAttribute("aria-pressed", String(showOnlyFavorites));
    favFilterBtn.textContent = showOnlyFavorites
        ? "♥ Favori Yemekler"
        : "♡ Favori Yemekler";
    applyFiltersAndSort();
});

// Yemek detay ve içerik ekranı
function showProductDetail(productId) {
    const product = products.find(function (item) {
        return item.id === productId;
    });

    if (!product) {
        return;
    }

    productList.hidden = true;
    detailView.hidden = false;
    document.querySelector(".search-area").hidden = true;
    message.hidden = true;

    productDetail.replaceChildren();

    const image = document.createElement("img");
    image.src = product.thumbnail;
    image.alt = product.title;

    const title = document.createElement("h2");
    title.textContent = product.title;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = `₺${product.price.toFixed(2)}`;

    const meta = document.createElement("p");
    meta.textContent = `Mutfak: ${product.categoryLabel} | Hazırlanma: ${product.prepTime} dk | Kalori: ${product.calories} kcal | Puan: ${product.rating} / 5 (${product.reviewCount} yorum)`;

    const ingTitle = document.createElement("h3");
    ingTitle.textContent = "Malzemeler";

    const ingList = document.createElement("ul");
    ingList.className = "ingredients-list";
    product.ingredients.forEach(function (ingredient) {
        const li = document.createElement("li");
        li.textContent = ingredient;
        ingList.appendChild(li);
    });

    productDetail.append(
        image,
        title,
        price,
        meta,
        ingTitle,
        ingList
    );

    window.scrollTo(0, 0);
}

// Geri dönme ve yenileme butonları
backBtn.addEventListener("click", function () {
    detailView.hidden = true;
    productList.hidden = false;
    document.querySelector(".search-area").hidden = false;
    message.hidden = false;
});

refreshBtn.addEventListener("click", function () {
    searchInput.value = "";
    categorySelect.value = "all";
    sortSelect.value = "default";
    showOnlyFavorites = false;
    favFilterBtn.classList.remove("active");
    favFilterBtn.setAttribute("aria-pressed", "false");
    favFilterBtn.textContent = "♡ Favori Yemekler";
    fetchProducts();
});

// İnternet bağlantısı durum kontrolü
function updateConnectionStatus() {
    if (navigator.onLine) {
        connectionStatus.textContent = "● Çevrim içi — Restoran menüleri aktif";
        connectionStatus.className = "status online";
    } else {
        connectionStatus.textContent = "● Çevrim dışı — Kayıtlı menüler görüntüleniyor";
        connectionStatus.className = "status offline";
    }
}

window.addEventListener("online", updateConnectionStatus);
window.addEventListener("offline", updateConnectionStatus);
updateConnectionStatus();

// Koyu / Aydınlık Tema Yönetimi
if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark-theme");
    themeBtn.textContent = "☀️";
}

themeBtn.addEventListener("click", function () {
    const isDark = document.body.classList.toggle("dark-theme");

    if (isDark) {
        localStorage.setItem("theme", "dark");
        themeBtn.textContent = "☀️";
    } else {
        localStorage.setItem("theme", "light");
        themeBtn.textContent = "🌙";
    }
});

// Uygulama yükleme (PWA Install) yönetimi
window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    installBtn.hidden = false;
});

installBtn.addEventListener("click", async function () {
    if (!deferredPrompt) {
        return;
    }

    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;

    if (result.outcome === "accepted") {
        console.log("Kullanıcı yüklemeyi kabul etti.");
    } else {
        console.log("Kullanıcı yüklemeyi reddetti.");
    }

    deferredPrompt = null;
    installBtn.hidden = true;
});

window.addEventListener("appinstalled", function () {
    installBtn.hidden = true;
    deferredPrompt = null;
    console.log("Uber Eats PWA uygulaması yüklendi.");
});

// Service Worker kaydı
if ("serviceWorker" in navigator) {
    window.addEventListener("load", async function () {
        try {
            const registration = await navigator.serviceWorker.register("./sw.js");
            console.log("Service Worker kaydedildi:", registration.scope);
        } catch (error) {
            console.error("Service Worker kayıt hatası:", error);
        }
    });
}

// Uygulamanın başlatılması
fetchProducts();