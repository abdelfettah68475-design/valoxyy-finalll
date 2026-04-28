const CART_STORAGE_KEY = "valoxy-cart-v1";
const SELECTED_PRODUCT_KEY = "valoxy-selected-product-v1";
const VALOXY_WHATSAPP_NUMBER = "+212674026548";

function normaliseId(value) {
    return (value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function loadCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    } catch (error) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function saveSelectedProduct(product) {
    localStorage.setItem(SELECTED_PRODUCT_KEY, JSON.stringify(product));
}

function loadSelectedProduct() {
    try {
        return JSON.parse(localStorage.getItem(SELECTED_PRODUCT_KEY) || "null");
    } catch (error) {
        return null;
    }
}

function getBadge() {
    return document.getElementById("my-cart-badge");
}

function updateCartBadge() {
    const badge = getBadge();
    if (!badge) return;

    const total = loadCart().reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = String(total);
    badge.classList.toggle("d-none", total === 0);
}

function renderCart() {
    const cart = loadCart();
    const itemsContainer = document.querySelector("[data-cart-items]");
    const emptyState = document.querySelector("[data-cart-empty]");
    const totalCount = document.querySelector("[data-cart-total-count]");
    const checkoutButton = document.querySelector("[data-cart-checkout]");

    if (totalCount) {
        totalCount.textContent = String(cart.reduce((sum, item) => sum + item.quantity, 0));
    }

    if (checkoutButton) {
        checkoutButton.disabled = cart.length === 0;
    }

    if (!itemsContainer || !emptyState) {
        updateCartBadge();
        return;
    }

    if (cart.length === 0) {
        itemsContainer.innerHTML = "";
        emptyState.hidden = false;
        updateCartBadge();
        return;
    }

    emptyState.hidden = true;
    itemsContainer.innerHTML = cart.map((item) => `
        <article class="cart-item">
            <img src="${item.image}" alt="${item.title}">
            <div>
                <h4>${item.title}</h4>
                <p>${item.meta || "Produit solaire VALOXY Services"}</p>
                <div class="cart-item-actions">
                    <button class="qty-btn" type="button" data-cart-action="decrease" data-product-id="${item.id}">-</button>
                    <span class="cart-qty">${item.quantity}</span>
                    <button class="qty-btn" type="button" data-cart-action="increase" data-product-id="${item.id}">+</button>
                    <button class="remove-btn" type="button" data-cart-action="remove" data-product-id="${item.id}">Supprimer</button>
                </div>
            </div>
            <a href="${item.url || "#"}" aria-label="Voir ${item.title}">
                <i class="ri-arrow-right-up-line"></i>
            </a>
        </article>
    `).join("");

    updateCartBadge();
}

function addToCart(product) {
    const cart = loadCart();
    const existing = cart.find((item) => item.id === product.id);

    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveCart(cart);
    renderCart();
}

function getCartCustomerNote() {
    return (document.getElementById("cart-customer-note")?.value || "").trim();
}

function buildCheckoutMessage() {
    const cart = loadCart();
    if (!cart.length) return "";

    const lines = [
        "Bonjour VALOXY Services,",
        "",
        "Je souhaite finaliser cette demande :",
        ...cart.map((item, index) => {
            const details = [
                `${index + 1}. ${item.title} x${item.quantity}`,
                item.price ? `Prix: ${item.price}` : "",
                item.meta ? `Détail: ${item.meta}` : ""
            ].filter(Boolean);

            return details.join(" | ");
        })
    ];

    const note = getCartCustomerNote();
    if (note) {
        lines.push("", `Précision du client : ${note}`);
    }

    lines.push("", "Merci de me recontacter pour confirmer la commande.");
    return lines.join("\n");
}

function checkoutCart() {
    const cart = loadCart();
    if (!cart.length) {
        window.alert("Votre panier est vide.");
        return;
    }

    const message = buildCheckoutMessage();
    const whatsappUrl = `https://wa.me/${VALOXY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener");
}

function updateCartQuantity(productId, change) {
    const cart = loadCart()
        .map((item) => item.id === productId ? { ...item, quantity: item.quantity + change } : item)
        .filter((item) => item.quantity > 0);

    saveCart(cart);
    renderCart();
}

function removeFromCart(productId) {
    const cart = loadCart().filter((item) => item.id !== productId);
    saveCart(cart);
    renderCart();
}

function extractProductData(trigger) {
    const card = trigger.closest(".product-item, .products__area--item, .inverter-card");
    if (!card) return null;

    const title = card.querySelector("h3")?.textContent?.trim() || "Produit solaire";
    const image = card.querySelector("img")?.getAttribute("src") || "logo.png";
    const meta = card.querySelector(".product-meta, .content p")?.textContent?.trim() || "";
    const id = card.dataset.productId || normaliseId(title);
    const price = card.querySelector(".price h4")?.textContent?.trim() || "";
    const discount = card.querySelector(".discount")?.textContent?.trim() || "";
    const badge = card.querySelector(".product-badge")?.textContent?.trim() || "";
    const category = card.dataset.category || inferCategory(title, meta);
    const brand = card.dataset.brandLabel || card.dataset.brand || inferBrand(title);
    const gallery = Array.from(card.querySelectorAll("img"))
        .map((img) => img.getAttribute("src"))
        .filter(Boolean);

    return {
        id,
        title,
        image,
        gallery: gallery.length ? [...new Set(gallery)] : [image],
        meta,
        price,
        discount,
        badge,
        category,
        brand
    };
}

function inferCategory(title, meta) {
    const text = `${title} ${meta}`.toLowerCase();
    if (text.includes("on-grid") || text.includes("ongrid") || text.includes("injection") || text.includes("d'injection") || text.includes("dinjection")) return "ongrid";
    if (text.includes("onduleur")) return "onduleurs";
    if (text.includes("regulateur") || text.includes("régulateur")) return "regulateurs";
    if (text.includes("variateur")) return "variateurs";
    if (text.includes("pompage") || text.includes("pompe")) return "pompage";
    if (text.includes("eclairage") || text.includes("éclairage")) return "eclairage";
    if (text.includes("coffret")) return "coffrets";
    if (text.includes("station") || text.includes("ecoflow") || text.includes("bluetti")) return "stations";
    if (text.includes("camera") || text.includes("caméra")) return "cameras";
    if (text.includes("dongle") || text.includes("wifi") || text.includes("accessoire")) return "accessoires";
    if (text.includes("batterie")) return "batteries";
    return "panneaux";
}

function inferBrand(title) {
    const text = title.toLowerCase();
    if (text.includes("jinko")) return "Jinko Solar";
    if (text.includes("must")) return "MUST";
    if (text.includes("sungrow")) return "Sungrow";
    if (text.includes("deye")) return "Deye";
    if (text.includes("huawei")) return "Huawei";
    if (text.includes("invt")) return "INVT";
    if (text.includes("canadian")) return "Canadian Solar";
    if (text.includes("trina")) return "Trina Solar";
    if (text.includes("dyness")) return "Dyness";
    if (text.includes("elitec")) return "Elitec";
    if (text.includes("outdo")) return "OUTDO";
    if (text.includes("ecoflow")) return "EcoFlow";
    if (text.includes("bluetti")) return "Bluetti";
    if (text.includes("brusol")) return "Brusol";
    if (text.includes("leoch")) return "Leoch";
    if (text.includes("ultracell")) return "Ultracell";
    if (text.includes("blue carbon")) return "Blue Carbon";
    if (text.includes("veichi")) return "Veichi";
    if (text.includes("solax")) return "Solax";
    if (text.includes("ja ")) return "JA Solar";
    return "VALOXY Services";
}

function mapBrandToFilterValue(brand) {
    const value = normalizeSearchText(brand).replace(/\s+/g, "");
    const map = new Map([
        ["jinkosolar", "jinko"],
        ["trinasolar", "trina"],
        ["canadiansolar", "canadian"],
        ["jasolar", "ja"],
        ["must", "must"],
        ["sungrow", "sungrow"],
        ["deye", "deye"],
        ["huawei", "huawei"],
        ["invt", "invt"],
        ["solax", "solax"],
        ["dyness", "dyness"],
        ["elitec", "elitec"],
        ["outdo", "outdo"],
        ["bluetti", "bluetti"],
        ["brusol", "brusol"],
        ["ultracell", "ultracell"],
        ["bluecarbon", "bluecarbon"],
        ["veichi", "veichi"]
    ]);

    return map.get(value) || "generic";
}

function normalizeSearchText(value) {
    return (value || "")
        .toString()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function getProductFeatures(product) {
    const map = {
        panneaux: [
            "Rendement élevé et qualité de fabrication sélectionnée",
            "Produit disponible en stock pour traitement rapide",
            "Livraison sur tout le Maroc",
            "Conseil technique VALOXY avant achat"
        ],
        onduleurs: [
            "Compatible avec installations solaires résidentielles et professionnelles",
            "Accompagnement sur le choix de puissance et configuration",
            "Livraison partout au Maroc",
            "Support VALOXY pour orientation produit"
        ],
        ongrid: [
            "Onduleur d'injection On-Grid pour raccordement réseau",
            "Solution adaptée aux projets résidentiels et professionnels",
            "Livraison partout au Maroc",
            "Support VALOXY pour orientation produit"
        ],
        accessoires: [
            "Accessoire compatible avec systèmes solaires sélectionnés",
            "Produit prêt à l'expédition",
            "Livraison nationale rapide",
            "Assistance VALOXY en cas de besoin"
        ],
        batteries: [
            "Stockage fiable pour améliorer l'autonomie énergétique",
            "Qualité sélectionnée pour usage solaire",
            "Livraison partout au Maroc",
            "Support VALOXY avant et après achat"
        ]
    };

    return map[product.category] || map.panneaux;
}

function getProductTechnicalSpecs(product) {
    const map = {
        panneaux: [
            ["Disponibilité", "En stock"],
            ["Livraison", "Partout au Maroc"],
            ["Usage", "Résidentiel et professionnel"],
            ["Service", "Accompagnement VALOXY"]
        ],
        onduleurs: [
            ["Disponibilité", "En stock"],
            ["Livraison", "Partout au Maroc"],
            ["Type", "Onduleur hybride / conversion solaire"],
            ["Service", "Orientation technique VALOXY"]
        ],
        ongrid: [
            ["Disponibilité", "En stock"],
            ["Livraison", "Partout au Maroc"],
            ["Type", "Onduleur d'injection On-Grid"],
            ["Service", "Orientation technique VALOXY"]
        ],
        accessoires: [
            ["Disponibilité", "En stock"],
            ["Livraison", "Partout au Maroc"],
            ["Compatibilité", "Selon modèle concerné"],
            ["Service", "Support VALOXY"]
        ],
        batteries: [
            ["Disponibilité", "En stock"],
            ["Livraison", "Partout au Maroc"],
            ["Application", "Stockage d'énergie solaire"],
            ["Service", "Conseil avant achat"]
        ]
    };

    return map[product.category] || map.panneaux;
}

function getProductLongDescription(product) {
    const descriptions = {
        panneaux: `Ce produit est destiné aux installations solaires recherchant un bon rendement, une intégration simple et une disponibilité rapide. VALOXY Services le propose pour les projets résidentiels, professionnels et les besoins d'extension d'installation avec accompagnement avant achat.`,
        onduleurs: `Cet onduleur est pensé pour une intégration fiable dans une installation solaire moderne. Il convient aux projets qui demandent de la stabilité, une bonne compatibilité avec les équipements du système et un accompagnement sérieux pour le choix de la puissance et de la configuration.`,
        ongrid: `Cet onduleur d'injection On-Grid est conçu pour les installations raccordées au réseau. Il permet une conversion stable de l'énergie solaire et convient aux projets résidentiels, tertiaires et professionnels recherchant un équipement fiable avec accompagnement VALOXY.`,
        accessoires: `Cet accessoire complète efficacement votre installation solaire. Il a été sélectionné pour sa compatibilité, sa praticité d'intégration et sa disponibilité rapide afin de faciliter vos montages, extensions ou mises à niveau.`,
        batteries: `Cette batterie répond aux besoins de stockage d'énergie pour les installations solaires résidentielles ou professionnelles. Elle permet d'améliorer l'autonomie du système et de bénéficier d'une solution disponible avec accompagnement VALOXY.`
    };

    return descriptions[product.category] || descriptions.panneaux;
}

function getProductUsageHighlights(product) {
    const highlights = {
        panneaux: [
            "Convient aux maisons, commerces et projets d'installation solaire",
            "Solution intéressante pour améliorer la production énergétique",
            "Accompagnement VALOXY pour choisir la puissance adaptée"
        ],
        onduleurs: [
            "Idéal pour installations solaires avec besoin de conversion fiable",
            "Adapté aux projets résidentiels et professionnels",
            "Support VALOXY pour choisir le bon modèle selon votre usage"
        ],
        ongrid: [
            "Idéal pour installations photovoltaïques raccordées au réseau",
            "Adapté aux maisons, commerces et petits projets professionnels",
            "Support VALOXY pour choisir le bon modèle selon la puissance souhaitée"
        ],
        accessoires: [
            "Permet de compléter ou optimiser votre installation existante",
            "Compatible avec différents besoins de montage ou de connexion",
            "Disponible avec conseil VALOXY pour une intégration simple"
        ],
        batteries: [
            "Permet d'améliorer l'autonomie de votre installation solaire",
            "Convient aux besoins de stockage résidentiel et petit tertiaire",
            "Conseil VALOXY pour le bon dimensionnement selon votre usage"
        ]
    };

    return highlights[product.category] || highlights.panneaux;
}

function estimateOldPrice(price, discountText) {
    const current = Number((price || "").replace(/[^\d.]/g, ""));
    const percent = Number((discountText || "").replace(/[^\d]/g, ""));
    if (!current || !percent) return "";
    const old = Math.round(current / (1 - percent / 100));
    return `${old.toLocaleString("fr-FR")} MAD`;
}

function buildProductUrl(product) {
    return `product.html?id=${encodeURIComponent(product.id)}`;
}

function prepareProduct(product) {
    return {
        ...product,
        url: buildProductUrl(product)
    };
}

function navigateToProduct(product) {
    const prepared = prepareProduct(product);
    saveSelectedProduct(prepared);
    window.location.href = prepared.url;
}

function resolveSelectedProduct() {
    const storedProduct = loadSelectedProduct();
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");

    if (!requestedId) return storedProduct;
    if (storedProduct && storedProduct.id === requestedId) return storedProduct;
    return storedProduct;
}

function updateProductMeta(product) {
    if (!product) return;

    document.title = `${product.title} - VALOXY Services`;

    const description = document.querySelector('meta[name="description"]');
    if (description) {
        description.setAttribute(
            "content",
            `${product.title} : ${product.price || "prix disponible sur demande"}, livraison partout au Maroc, produit en stock et accompagnement VALOXY Services.`
        );
    }
}

function renderProductDetail(product) {
    const container = document.querySelector("[data-product-detail]");
    if (!container || !product) return;

    const features = getProductFeatures(product);
    const oldPrice = estimateOldPrice(product.price, product.discount);
    const badge = product.badge || product.brand || "VALOXY";

    container.innerHTML = `
        <div class="product-detail__media">
            <img src="${product.image}" alt="${product.title}">
        </div>
        <div class="product-detail__head">
            <div class="product-detail__badge">
                <i class="ri-flashlight-line"></i>
                <span>${badge}</span>
            </div>
            <h3>${product.title}</h3>
            <div class="product-detail__price">
                <strong>${product.price || "Prix sur demande"}</strong>
                ${oldPrice ? `<span class="product-detail__old">${oldPrice}</span>` : ""}
            </div>
            <p class="product-detail__meta">${product.meta || "Produit solaire sélectionné par VALOXY Services avec disponibilité rapide et accompagnement professionnel."}</p>
        </div>
        <div class="product-detail__info">
            <div><i class="ri-checkbox-circle-line"></i><span>Produit déjà en stock</span></div>
            <div><i class="ri-truck-line"></i><span>Livraison sur tout le Maroc</span></div>
            <div><i class="ri-shield-check-line"></i><span>Qualité de service VALOXY</span></div>
            <div><i class="ri-customer-service-2-line"></i><span>Conseil technique et accompagnement client</span></div>
        </div>
        <div class="product-detail__features">
            <h4>Informations produit</h4>
            <ul>
                ${features.map((feature) => `<li>${feature}</li>`).join("")}
            </ul>
        </div>
        <div class="product-detail__actions">
            <button class="fronty-btn-block add-to-cart" type="button">Ajouter au panier</button>
        </div>
    `;

    const action = container.querySelector(".add-to-cart");
    if (action) {
        action.dataset.productId = product.id;
    }
}

function renderDedicatedProductPage() {
    const container = document.querySelector("[data-product-page]");
    if (!container) return;

    const product = resolveSelectedProduct();
    if (!product) {
        container.innerHTML = `
            <div class="product-page__empty">
                <h1>Produit introuvable</h1>
                <p>Retournez au catalogue pour choisir un produit VALOXY Services.</p>
                <a class="fronty-btn-block" href="products.html">Voir le catalogue</a>
            </div>
        `;
        return;
    }

    const features = getProductFeatures(product);
    const specs = getProductTechnicalSpecs(product);
    const usageHighlights = getProductUsageHighlights(product);
    const longDescription = getProductLongDescription(product);
    const oldPrice = estimateOldPrice(product.price, product.discount);
    const badge = product.badge || product.brand || "VALOXY";
    const gallery = product.gallery?.length ? product.gallery : [product.image];

    updateProductMeta(product);

    container.innerHTML = `
        <nav class="product-page__breadcrumb" aria-label="Fil d'ariane">
            <a href="index.html">Accueil</a>
            <i class="ri-arrow-right-s-line"></i>
            <a href="products.html">Catalogue</a>
            <i class="ri-arrow-right-s-line"></i>
            <span>${product.title}</span>
        </nav>
        <section class="product-page__hero">
            <div class="product-page__gallery">
                <div class="product-page__main-image">
                    <img src="${gallery[0]}" alt="${product.title}" data-product-main-image>
                </div>
                <div class="product-page__thumbs">
                    ${gallery.map((image, index) => `
                        <button type="button" class="product-page__thumb${index === 0 ? " is-active" : ""}" data-product-thumb="${image}">
                            <img src="${image}" alt="${product.title}">
                        </button>
                    `).join("")}
                </div>
            </div>
            <div class="product-page__summary">
                <div class="product-detail__badge">
                    <i class="ri-flashlight-line"></i>
                    <span>${badge}</span>
                </div>
                <h1>${product.title}</h1>
                <div class="product-detail__price">
                    <strong>${product.price || "Prix sur demande"}</strong>
                    ${oldPrice ? `<span class="product-detail__old">${oldPrice}</span>` : ""}
                </div>
                <p class="product-page__meta">${product.meta || "Produit solaire sélectionné par VALOXY Services avec disponibilité rapide, livraison partout au Maroc et accompagnement professionnel."}</p>
                <div class="product-detail__info">
                    <div><i class="ri-checkbox-circle-line"></i><span>Produit en stock</span></div>
                    <div><i class="ri-truck-line"></i><span>Livraison partout au Maroc</span></div>
                    <div><i class="ri-shield-check-line"></i><span>Qualité de service VALOXY</span></div>
                    <div><i class="ri-customer-service-2-line"></i><span>Conseil avant et après achat</span></div>
                </div>
                <div class="product-page__actions">
                    <button class="fronty-btn-block add-to-cart" type="button" data-product-id="${product.id}">Ajouter au panier</button>
                    <a class="product-page__back" href="products.html">Retour catalogue</a>
                </div>
                <div class="product-page__mini-grid">
                    <div class="product-page__mini-card">
                        <i class="ri-map-pin-line"></i>
                        <div><strong>Livraison nationale</strong><span>Expédition sur tout le Maroc</span></div>
                    </div>
                    <div class="product-page__mini-card">
                        <i class="ri-store-2-line"></i>
                        <div><strong>Disponibilité</strong><span>Produit déjà en stock</span></div>
                    </div>
                </div>
            </div>
        </section>
        <section class="product-page__details">
            <div class="product-page__card">
                <h2>Description</h2>
                <p>${product.meta || longDescription}</p>
                <p>${longDescription}</p>
                <ul>
                    ${features.map((feature) => `<li>${feature}</li>`).join("")}
                </ul>
            </div>
            <div class="product-page__card">
                <h2>Caractéristiques</h2>
                <div class="product-page__specs">
                    ${specs.map(([label, value]) => `
                        <div class="product-page__spec-row">
                            <span>${label}</span>
                            <strong>${value}</strong>
                        </div>
                    `).join("")}
                </div>
            </div>
            <div class="product-page__card">
                <h2>Utilisation et services</h2>
                <ul>
                    ${usageHighlights.map((item) => `<li>${item}</li>`).join("")}
                    <li>Livraison nationale sur tout le Maroc</li>
                    <li>Produits disponibles déjà en stock</li>
                    <li>Réactivité et accompagnement client</li>
                    <li>Service sérieux pour orienter vos achats solaires</li>
                </ul>
            </div>
        </section>
    `;

    window.__currentProductDetail = product;

    const mainImage = container.querySelector("[data-product-main-image]");
    container.querySelectorAll("[data-product-thumb]").forEach((thumb) => {
        thumb.addEventListener("click", () => {
            if (!mainImage) return;
            mainImage.src = thumb.dataset.productThumb;
            container.querySelectorAll(".product-page__thumb").forEach((node) => node.classList.remove("is-active"));
            thumb.classList.add("is-active");
        });
    });
}

function setOverlayState(active) {
    const overlay = document.querySelector("[data-overlay]");
    if (!overlay) return;
    overlay.classList.toggle("active", active);
    document.body.classList.toggle("drawer-open", active);
}

function closeDrawers() {
    document.querySelectorAll("[data-drawer].active").forEach((drawer) => drawer.classList.remove("active"));
    setOverlayState(false);
}

function openDrawer(name) {
    const drawer = document.querySelector(`[data-drawer="${name}"]`);
    if (!drawer) return;
    closeDrawers();
    drawer.classList.add("active");
    setOverlayState(true);
}

function initDrawers() {
    document.querySelectorAll("[data-drawer-open]").forEach((button) => {
        button.addEventListener("click", (event) => {
            event.preventDefault();
            openDrawer(button.dataset.drawerOpen);
        });
    });

    document.querySelectorAll("[data-drawer-close]").forEach((button) => {
        button.addEventListener("click", closeDrawers);
    });

    document.querySelector("[data-overlay]")?.addEventListener("click", closeDrawers);

    document.querySelectorAll("[data-drawer] a").forEach((link) => {
        link.addEventListener("click", () => {
            closeDrawers();
        });
    });
}

function initSearchToggle() {
    const toggle = document.getElementById("toggle_search");
    const search = document.querySelector(".search");
    if (!toggle || !search) return;

    toggle.addEventListener("click", (event) => {
        event.preventDefault();
        search.classList.toggle("active");
    });
}

function initSwipers() {
    if (typeof Swiper === "undefined") return;

    if (document.querySelector(".swiper-hero")) {
        new Swiper(".swiper-hero", {
            loop: true,
            autoplay: { delay: 3500, disableOnInteraction: false },
            navigation: {
                nextEl: ".hero__section .swiper-button-next",
                prevEl: ".hero__section .swiper-button-prev",
            },
        });
    }

    if (document.querySelector(".swiper-categories")) {
        new Swiper(".swiper-categories", {
            slidesPerView: 2,
            spaceBetween: 15,
            navigation: {
                nextEl: ".category__area--scroll .swiper-button-next",
                prevEl: ".category__area--scroll .swiper-button-prev",
            },
            breakpoints: {
                576: { slidesPerView: 3 },
                768: { slidesPerView: 4 },
                992: { slidesPerView: 5 },
                1200: { slidesPerView: 6 },
            },
        });
    }

    if (document.querySelector(".swiper-normal")) {
        new Swiper(".swiper-normal", {
            slidesPerView: 1,
            spaceBetween: 20,
            breakpoints: {
                768: { slidesPerView: 2 },
                992: { slidesPerView: 3 },
            },
        });
    }

    if (document.querySelector(".swiper-inverters")) {
        new Swiper(".swiper-inverters", {
            slidesPerView: 1,
            spaceBetween: 20,
            navigation: {
                nextEl: ".inverter-gallery .swiper-button-next",
                prevEl: ".inverter-gallery .swiper-button-prev",
            },
            breakpoints: {
                768: { slidesPerView: 2 },
                1100: { slidesPerView: 3 },
            },
        });
    }
}

function filterProducts() {
    const items = document.querySelectorAll(".product-item");
    if (!items.length) return;
    const searchQuery = normalizeSearchText(document.querySelector('#searchForm input[name="search"]')?.value || "");

    const selectedBrands = Array.from(
        document.querySelectorAll('.brands input[type="checkbox"]:checked')
    ).map((checkbox) => checkbox.value);

    const selectedCategories = Array.from(
        document.querySelectorAll('.categories-filter input[type="checkbox"]:checked')
    ).map((checkbox) => checkbox.value);

    items.forEach((item) => {
        const brandMatch = selectedBrands.length === 0 || selectedBrands.includes(item.dataset.brand);
        const categoryMatch = selectedCategories.length === 0 || selectedCategories.includes(item.dataset.category);
        const searchableText = normalizeSearchText(`${item.textContent} ${item.dataset.brand || ""} ${item.dataset.category || ""}`);
        const searchMatch = !searchQuery || searchableText.includes(searchQuery);
        const visible = brandMatch && categoryMatch && searchMatch;
        item.style.display = visible ? "" : "none";
    });

    document.querySelectorAll("[data-filter-category]").forEach((link) => {
        link.classList.toggle("is-active", selectedCategories.includes(link.dataset.filterCategory));
    });
}

function setCategoryFilter(category, shouldScroll = false) {
    if (!category) return;

    document.querySelectorAll('.categories-filter input[type="checkbox"]').forEach((checkbox) => {
        checkbox.checked = checkbox.value === category;
    });

    filterProducts();

    const url = new URL(window.location.href);
    url.searchParams.set("category", category);
    window.history.replaceState({}, "", url);

    if (shouldScroll) {
        document.getElementById("products-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function initCategoryFiltering() {
    const params = new URLSearchParams(window.location.search);
    const category = params.get("category");

    if (category && document.querySelector(".product-item")) {
        setCategoryFilter(category, false);
    }

    document.querySelectorAll("[data-filter-category]").forEach((link) => {
        link.addEventListener("click", (event) => {
            const targetCategory = link.dataset.filterCategory;
            if (!targetCategory || !document.querySelector(".product-item")) return;

            event.preventDefault();
            closeDrawers();
            setCategoryFilter(targetCategory, true);
        });
    });

    document.querySelectorAll(".categories-filter .item").forEach((item) => {
        item.addEventListener("click", (event) => {
            if (event.target.matches("input, label")) return;
            const checkbox = item.querySelector('input[type="checkbox"]');
            if (!checkbox) return;
            checkbox.checked = !checkbox.checked;
            filterProducts();
        });
    });

    document.querySelectorAll('.categories-filter input[type="checkbox"]').forEach((checkbox) => {
        checkbox.addEventListener("change", filterProducts);
    });

    document.querySelectorAll('.brands input[type="checkbox"]').forEach((checkbox) => {
        checkbox.addEventListener("change", filterProducts);
    });

    document.querySelector("[data-filter-reset]")?.addEventListener("click", () => {
        document.querySelectorAll('.categories-filter input[type="checkbox"], .brands input[type="checkbox"]').forEach((checkbox) => {
            checkbox.checked = false;
        });
        const input = document.querySelector('#searchForm input[name="search"]');
        if (input) input.value = "";
        window.history.replaceState({}, "", window.location.pathname);
        filterProducts();
    });
}

function initCartEvents() {
    document.addEventListener("click", (event) => {
        const addButton = event.target.closest(".add-to-cart");
        if (addButton) {
            event.preventDefault();
            const insideDetail = addButton.closest("[data-product-detail], [data-product-page]");
            const product = insideDetail ? window.__currentProductDetail : extractProductData(addButton);
            if (product) {
                addToCart(prepareProduct(product));
                openDrawer("cart");
            }
            return;
        }

        const actionButton = event.target.closest("[data-cart-action]");
        if (!actionButton) return;

        const { cartAction, productId } = actionButton.dataset;
        if (cartAction === "increase") updateCartQuantity(productId, 1);
        if (cartAction === "decrease") updateCartQuantity(productId, -1);
        if (cartAction === "remove") removeFromCart(productId);
    });

    document.querySelector("[data-cart-checkout]")?.addEventListener("click", checkoutCart);
}

function initProductDetails() {
    document.addEventListener("click", (event) => {
        const trigger = event.target.closest(
            ".product-item .top img, .products__area--item .top img, .product-item h3, .products__area--item h3, .ri-search-line"
        );
        if (!trigger) return;

        const card = trigger.closest(".product-item, .products__area--item, .inverter-card");
        if (!card) return;

        event.preventDefault();

        const title = card.querySelector("h3")?.textContent?.trim() || "Produit solaire";
        const image = card.querySelector("img")?.getAttribute("src") || "logo.png";
        const meta = card.querySelector(".product-meta, .content p")?.textContent?.trim() || "";
        const price = card.querySelector(".price h4")?.textContent?.trim() || "Prix sur demande";
        const discount = card.querySelector(".discount")?.textContent?.trim() || "";
        const badge = card.querySelector(".product-badge")?.textContent?.trim() || "";
        const id = card.dataset.productId || normaliseId(title);
        const category = card.dataset.category || inferCategory(title, meta);
        const brand = card.dataset.brandLabel || card.dataset.brand || inferBrand(title);

        const gallery = Array.from(card.querySelectorAll("img"))
            .map((img) => img.getAttribute("src"))
            .filter(Boolean);

        const product = { id, title, image, gallery, meta, price, discount, badge, category, brand };
        navigateToProduct(product);
    });
}

function hydrateProductLinks() {
    const cards = document.querySelectorAll(".product-item, .products__area--item, .inverter-card");
    cards.forEach((card) => {
        const product = extractProductData(card);
        if (!product) return;

        const url = buildProductUrl(product);
        const linkTargets = card.querySelectorAll(".media, .content, .content h3, .ri-search-line");

        card.dataset.productId = product.id;

        linkTargets.forEach((node) => {
            if (node.tagName === "A") {
                node.setAttribute("href", url);
            }
        });
    });
}

function initProductSearch() {
    const form = document.getElementById("searchForm");
    if (!form) return;

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        filterProducts();
    });

    form.querySelector('input[name="search"]')?.addEventListener("input", filterProducts);
}

function injectProductTrust() {
    const cards = document.querySelectorAll(".product-item, .products__area--item, .inverter-card");
    cards.forEach((card) => {
        const content = card.querySelector(".content");
        if (!content || content.querySelector(".product-trust")) return;

        const trust = document.createElement("div");
        trust.className = "product-trust";
        trust.innerHTML = [
            "<span><i class='ri-checkbox-circle-line'></i> En stock</span>",
            "<span><i class='ri-truck-line'></i> Livraison partout au Maroc</span>",
            "<span><i class='ri-shield-check-line'></i> Service VALOXY</span>"
        ].join("");

        content.appendChild(trust);
    });
}

function injectProductBranding() {
    const cards = document.querySelectorAll(".product-item, .products__area--item, .inverter-card");

    cards.forEach((card) => {
        const visualContainer = card.querySelector(".top, .media");
        const content = card.querySelector(".content");

        if (visualContainer && !visualContainer.querySelector(".product-visual-brand")) {
            const visualBrand = document.createElement("div");
            visualBrand.className = "product-visual-brand";
            visualBrand.innerHTML = `<img src="logo.png" alt="VALOXY Services">`;
            visualContainer.appendChild(visualBrand);
        }

        if (content && !content.querySelector(".product-branding")) {
            const branding = document.createElement("div");
            branding.className = "product-branding";
            branding.innerHTML = `
                <div class="product-branding__phone">
                    <i class="ri-phone-line"></i>
                    <span>+212674026548</span>
                </div>
                <div class="product-branding__logo">
                    <img src="logo.png" alt="VALOXY Services">
                </div>
            `;
            content.appendChild(branding);
        }
    });
}

function inferImportedPhotoType(file) {
    const text = file.toLowerCase();
    if (text.includes("banner") || text.endsWith("/products.jpg") || text.includes("back1") || text.includes("next-match")) return "Banniere";
    if (text.includes("batterie") || text.includes("kwh") || text.includes("lifepo") || text.includes("lp1600")) return "Batterie";
    if (text.includes("jinko") || text.includes("canadian") || text.includes("trina") || text.includes("panneau") || text.includes("solarie")) return "Panneau";
    if (text.includes("onduleur") || text.includes("inverter") || text.includes("sun2000") || text.includes("solax") || text.includes("deye") || text.includes("huawei")) return "Onduleur";
    if (text.includes("variateur") || text.includes("si23")) return "Variateur";
    if (text.includes("coffret") || text.includes("boite") || text.includes("mc4") || text.includes("cable") || text.includes("cosse") || text.includes("select-xb2") || text.includes("dps-2p")) return "Accessoire";
    if (text.includes("meter") || text.includes("smart-power") || text.includes("dtsu") || text.includes("ddsu") || text.includes("transformateur") || text.includes("amperemetre") || text.includes("testeur")) return "Mesure";
    if (text.includes("chauffe-eau") || text.includes("equipo-solar")) return "Thermique";
    if (text.includes("blue-carbon") || text.includes("den-op")) return "Eclairage";
    return "Photo";
}

const IMPORTED_PHOTO_FALLBACK_TITLES = {
    "Clean Energy": {
        Banniere: "Visuel Clean Energy",
        Batterie: "Batterie solaire Clean Energy",
        Panneau: "Panneau solaire Clean Energy",
        Onduleur: "Onduleur solaire Clean Energy",
        Variateur: "Variateur solaire Clean Energy",
        Accessoire: "Accessoire solaire Clean Energy",
        Mesure: "Mesure electrique Clean Energy",
        Thermique: "Solution thermique Clean Energy",
        Eclairage: "Eclairage solaire Clean Energy",
        Photo: "Produit solaire Clean Energy"
    },
    "VALOXY Services": {
        Banniere: "Visuel VALOXY Services",
        Batterie: "Batterie solaire VALOXY Services",
        Panneau: "Panneau solaire VALOXY Services",
        Onduleur: "Onduleur solaire VALOXY Services",
        Variateur: "Variateur solaire VALOXY Services",
        Accessoire: "Accessoire VALOXY Services",
        Mesure: "Mesure electrique VALOXY Services",
        Thermique: "Solution thermique VALOXY Services",
        Eclairage: "Eclairage solaire VALOXY Services",
        Photo: "Produit solaire VALOXY Services"
    }
};

function getImportedPhotoSource(file, type = inferImportedPhotoType(file)) {
    const text = file.toLowerCase();

    const valoxyPatterns = [
        /banner-pc-003/,
        /banner-pc-005/,
        /products\.jpg$/
    ];
    if (valoxyPatterns.some((pattern) => pattern.test(text))) return "VALOXY Services";

    const cleanEnergyPatterns = [
        /cleanergy/,
        /cleanenergy/,
        /back1/,
        /next-match/,
        /whatsapp-image/,
        /screenshot-\d{4}-\d{2}-\d{2}/,
        /456606119-1238157960950698/,
        /49-430x608/,
        /52-430x608/,
        /4c48265e-b1da-49e4-96de-cad8e9d276b8/,
        /4c6f9a5bc25f425cabfcc3958511d115/,
        /5dae741e-9d4f-4c59-aa4d-a4f61c545357/,
        /b3c5b10a-0441-45a6-8b78-8f9ec2e57582/,
        /r-4-430x281/
    ];
    if (cleanEnergyPatterns.some((pattern) => pattern.test(text))) return "Clean Energy";

    const specialEnergyPatterns = [
        /deye/,
        /must/,
        /huawei/,
        /solax/,
        /jinko/,
        /trina/,
        /canadian/,
        /coffret/,
        /chauffe-eau/,
        /equipo-solar/,
        /mc4/,
        /ddsu666/,
        /dtsu666/,
        /eastron/,
        /ut673pv/,
        /si23/,
        /outdo/,
        /blue-carbon/,
        /batterie/,
        /lifepo/,
        /sun2000/,
        /transformateur/,
        /amperemetre/,
        /cosse/,
        /cable/,
        /boite-de-jonction/,
        /dps-2p/,
        /select-xb2/,
        /hsc8/,
        /36-011485/,
        /bct-kit-solarie/,
        /pocket-lan/,
        /ad16-22sm/
    ];
    if (specialEnergyPatterns.some((pattern) => pattern.test(text))) return "VALOXY Services";

    if (type !== "Photo") return "VALOXY Services";
    return "Clean Energy";
}

function getImportedPhotoFallbackTitle(type, source, index) {
    const normalizedSource = source === "Special Energy" ? "VALOXY Services" : source;
    const sourceTitles = IMPORTED_PHOTO_FALLBACK_TITLES[normalizedSource] || IMPORTED_PHOTO_FALLBACK_TITLES["VALOXY Services"];
    return sourceTitles[type] || `Produit importe ${index + 1}`;
}

function getImportedPhotoSourceNote(source) {
    if (source === "Clean Energy") {
        return "Nom aligne sur le catalogue Clean Energy.";
    }

    return "Nom integre au catalogue VALOXY Services.";
}

function isWeakImportedPhotoTitle(title) {
    const normalized = title.toLowerCase().trim();
    const compact = normalized.replace(/\s+/g, "");
    const meaningfulTokens = /\b(?:deye|must|huawei|solax|jinko|trina|canadian|smart|solar|solaire|battery|batterie|dongle|sensor|meter|coffret|cable|connecteurs|chauffe|lan|mc4|blue|carbon|kit|pompage|clean|energy|special|sun2000|dtsu|ddsu|outdo|inverter|panneau|variateur)\b/;

    if (!normalized || normalized.length < 6) return true;
    if (/^(?:photo importee|images|rk|u)$/.test(normalized)) return true;
    if (/^oip \d+$/.test(normalized)) return true;
    if (/^next match(?: \d+)?$/.test(normalized)) return true;
    if (/^d nq np\b/.test(normalized)) return true;
    if (/^screenshot \d{4}/.test(normalized)) return true;
    if (/^whatsapp image \d{4}/.test(normalized)) return true;
    if (/^[\d\s]+$/.test(normalized)) return true;
    if (/^[a-f0-9-]{18,}$/i.test(compact)) return true;
    if (/^[a-z0-9 ]+$/.test(normalized) && /\d/.test(normalized) && !meaningfulTokens.test(normalized)) return true;

    return false;
}

function getImportedPhotoOverrides(file) {
    const text = file.toLowerCase();

    const overrides = [
        {
            test: /deye-5-32kwh-lithium-phosphate-battery/,
            title: "Batterie Lithium DEYE - 5.3kWh (LiFePO4)",
            description: "Batterie lithium de stockage pour installation solaire residentielle ou professionnelle avec bonne autonomie."
        },
        {
            test: /batterie-deye-wd-g12100/,
            title: "Batterie Deye WD-G12100 12.8 V 100 Ah",
            description: "Batterie lithium 12.8V 100Ah adaptee au stockage solaire et aux systemes de secours."
        },
        {
            test: /batterie-solaire-deye-se-g5-1/,
            title: "Batterie Deye 5.12 kWh 100 Ah - LiFePO4",
            description: "Module LiFePO4 5.12kWh pour stockage d'energie solaire avec usage residentiel et petite installation pro."
        },
        {
            test: /must-lp1600/,
            title: "Batterie Lithium MUST 5.1 KWH LP1600",
            description: "Batterie lithium MUST avec BMS et WiFi pour systemes de stockage solaire modernes."
        },
        {
            test: /batterie-solaire-lithium-5-kwh-48v-elitec/,
            title: "Batterie Lithium Elitec EL5 - 5 kWh 48V",
            description: "Solution de stockage 48V pour ameliorer l'autonomie et la continuite de service."
        },
        {
            test: /36-011485(?:[_-]1)?/,
            title: "Huawei Smart Power Sensor Triphase DTSU666-H",
            description: "Capteur de puissance Huawei pour mesure triphase, supervision energetique et integration FusionSolar."
        },
        {
            test: /06-sun2000l-30ktl-m3/,
            title: "Huawei SUN2000L 30KTL-M3",
            description: "Onduleur Huawei de forte puissance pour production solaire professionnelle et injection reseau."
        },
        {
            test: /bi-huawei-sun2000-100-115ktl-m2/,
            title: "Huawei SUN2000 100-115KTL-M2",
            description: "Onduleur triphase Huawei destine aux installations de grande puissance et aux sites industriels."
        },
        {
            test: /huawei-sun2000-60ktl-m0/,
            title: "Huawei SUN2000 60KTL-M0",
            description: "Onduleur Huawei 60KTL pour production photovoltaïque connectee au reseau."
        },
        {
            test: /onduleur-intelligent-sun2000-185ktl-h1-huawei/,
            title: "Huawei SUN2000 185KTL-H1",
            description: "Onduleur intelligent haute puissance pour centrales et projets solaires industriels."
        },
        {
            test: /solar-inverters-huawei-sun2000-5ktl-m1/,
            title: "Huawei SUN2000 5KTL-M1",
            description: "Onduleur hybride compact pour maison, villa et stockage solaire residentiel."
        },
        {
            test: /huawei-smart-dongle-wlan-fe-1/,
            title: "Huawei Smart Dongle WLAN-FE",
            description: "Dongle de communication pour supervision locale et suivi des performances Huawei."
        },
        {
            test: /huawei-smart-dongle-4g/,
            title: "Huawei Smart Dongle 4G",
            description: "Module de communication 4G pour supervision a distance des installations photovoltaïques."
        },
        {
            test: /huawei-smart-power-sensor-ddsu666-h-01/,
            title: "Huawei Smart Power Sensor DDSU666-H",
            description: "Compteur intelligent pour mesure d'energie, suivi des consommations et optimisation solaire."
        },
        {
            test: /dtsu666-ct/,
            title: "Compteur DTSU666-CT",
            description: "Compteur de mesure triphase pour supervision de l'energie et integration onduleur."
        },
        {
            test: /chint-ddsu666-dtsu666/,
            title: "Compteur CHINT DDSU666 / DTSU666",
            description: "Compteur Modbus RS485 pour controle, suivi et gestion des installations electriques solaires."
        },
        {
            test: /advanced-3-phase-energy-meter-eastron-sdm630/,
            title: "Compteur Eastron SDM630",
            description: "Compteur triphase de mesure d'energie pour tableaux, supervision et applications solaires."
        },
        {
            test: /transformateur-de-courant-encapsule/,
            title: "Transformateur de Courant Encapsule TC1000/5",
            description: "Transformateur de courant pour mesures precises dans les armoires et tableaux electriques."
        },
        {
            test: /amperemetre-analogique-100a/,
            title: "Ampèremètre 100A - Tableau electrique",
            description: "Instrument analogique pour surveillance du courant dans les tableaux electriques et sites solaires."
        },
        {
            test: /ut673pv/,
            title: "Testeur Solaire MPPT UT673PV",
            description: "Appareil de test pour verification rapide des panneaux et du point de puissance maximale."
        },
        {
            test: /solax-power-x3-max-x3-20k/,
            title: "Solax X3-MAX 20K TL",
            description: "Onduleur Solax triphase 20kW pour projets commerciaux et injection reseau haute performance."
        },
        {
            test: /solax-x3-10-0-t/,
            title: "Solax X3 10.0-T",
            description: "Onduleur Solax triphase pour production solaire raccordee au reseau."
        },
        {
            test: /x1miniwebfront/,
            title: "Solax X1 Mini",
            description: "Onduleur compact Solax pour installations residentes et petits projets photovoltaïques."
        },
        {
            test: /si23-1-430x323/,
            title: "Variateur Veichi SI23",
            description: "Variateur solaire pour pompage et pilotage de moteur avec fonctionnement fiable."
        },
        {
            test: /jinko-solar-jkm315m-60-eagle-perc-315-wc/,
            title: "Jinko Solar JKM315M-60 Eagle PERC 315Wc",
            description: "Panneau solaire Jinko pour installations residentielles et petits projets autonomes."
        },
        {
            test: /jinko-580-590-595-1/,
            title: "Jinko Solar 580W - 595W",
            description: "Panneaux haute puissance pour projets residentiels, agricoles et professionnels."
        },
        {
            test: /trinasolar575-600/,
            title: "Trina Solar 575W - 600W",
            description: "Module photovoltaïque de grande puissance pour toitures, hangars et installations pro."
        },
        {
            test: /trinasolar-590-620/,
            title: "Trina Solar 590W - 620W",
            description: "Panneau solaire haute performance destine aux besoins energetiques eleves."
        },
        {
            test: /trinasolar-595-720-1/,
            title: "Trina Solar 595W - 720W",
            description: "Gamme Trina Solar pour centrales, hangars et projets a haut rendement."
        },
        {
            test: /canadian-solar-700w-1/,
            title: "Canadian Solar 700W",
            description: "Panneau haute puissance pour installations commerciales et projets de forte capacite."
        },
        {
            test: /canadian-solar-710w/,
            title: "Canadian Solar 710W",
            description: "Module photovoltaïque grande puissance adapte aux installations professionnelles."
        },
        {
            test: /canadian-solar-29-430x430/,
            title: "Panneau Canadian Solar",
            description: "Visuel de panneau Canadian Solar destine aux installations photovoltaïques a haut rendement."
        },
        {
            test: /chauffe-eau-solaire-economy-200-l/,
            title: "Chauffe-Eau Solaire Economy 200L",
            description: "Solution thermique 200 litres pour production d'eau chaude avec energie solaire."
        },
        {
            test: /equipo-solar-compacto-200l-2200-ohsol/,
            title: "Chauffe-Eau Solaire Compact 200L",
            description: "Systeme de chauffe-eau solaire compact pour maison, villa et usage quotidien."
        },
        {
            test: /coffret-electrique-ip65-18-modules/,
            title: "Coffret Electrique IP65 18 Modules",
            description: "Coffret de protection pour tableau solaire et distribution electrique en environnement protege."
        },
        {
            test: /coffret-etanche-24-modules-2x12-ip65/,
            title: "Coffret Etanche 24 Modules IP65",
            description: "Coffret 2x12 modules pour montage electrique solaire avec bonne protection contre les poussieres et projections."
        },
        {
            test: /boite-de-jonction-m11-en-resine/,
            title: "Boite de Jonction M11 en Resine",
            description: "Boite de raccordement pour connexion electrique et protection des liaisons."
        },
        {
            test: /products-mc4|zlucovacie-mc4-konektory-par-a/,
            title: "Connecteurs MC4",
            description: "Connecteurs MC4 pour raccordement rapide et fiable des panneaux solaires."
        },
        {
            test: /cosse-a-sertir/,
            title: "Cosse a Sertir",
            description: "Cosse de sertissage pour tableaux et liaisons electriques solaires."
        },
        {
            test: /cable-430x319/,
            title: "Cable Solaire",
            description: "Cable pour raccordement photovoltaïque et circulation securisee du courant."
        },
        {
            test: /dps-2p-220-vdc-20-40-ka-suntree/,
            title: "Parafoudre Suntree 2P 220VDC",
            description: "Protection contre les surtensions pour circuits solaires et tableaux DC."
        },
        {
            test: /select-xb2-bd21/,
            title: "Commutateur XB2-BD21",
            description: "Commutateur a bouton pour commande et pilotage dans les armoires electriques."
        },
        {
            test: /hsc8-6-4-high-quality-factory-outlets-crimping-pliers/,
            title: "Pince a Sertir HSC8 6-4",
            description: "Outil de sertissage pour embouts et travaux de cablage electrique."
        },
        {
            test: /61omxke87l-ac-sx679-luban-hs-520a-ratchet-pliers/,
            title: "Pince a Cliquet HS-520A",
            description: "Pince a sertir pour cables et cosses de forte section dans les installations electriques."
        },
        {
            test: /outdo-7b61651a-ce85-4337-a044-d8126644ad1e/,
            title: "Batterie OUTDO LiFePO4",
            description: "Batterie solaire de stockage pour autonomie quotidienne et secours electrique."
        },
        {
            test: /banner-pc-003/,
            title: "Banniere Veichi Variable Frequency Drive",
            description: "Visuel promotionnel pour la gamme de variateurs et entrainements Veichi."
        },
        {
            test: /banner-pc-005/,
            title: "Banniere Veichi Control System",
            description: "Visuel de communication pour les solutions de controle industriel et automatisation Veichi."
        },
        {
            test: /products\.jpg$/,
            title: "Banniere Gamme Produits INVT",
            description: "Visuel promotionnel presentant plusieurs equipements et solutions industrielles INVT."
        }
    ];

    return overrides.find((item) => item.test.test(text)) || null;
}

function formatImportedPhotoTitle(file, index, options = {}) {
    const { truncate = true } = options;
    const override = getImportedPhotoOverrides(file);
    if (override?.title) return override.title;
    const type = inferImportedPhotoType(file);
    const source = getImportedPhotoSource(file, type);

    const rawName = file.split("/").pop() || "";
    let title = rawName
        .replace(/\.[^.]+$/, "")
        .replace(/-\d{2,4}x\d{2,4}(?:q\d+)?/gi, " ")
        .replace(/\bpreview-rev-\d+\b/gi, " ")
        .replace(/\b(?:scaled|website|jpg|jpeg|png|avif|webp)\b/gi, " ")
        .replace(/[_-]+/g, " ")
        .replace(/\s{2,}/g, " ")
        .trim();

    if (!title || /^[\d\s]+$/.test(title) || title.length < 4) {
        return getImportedPhotoFallbackTitle(type, source, index);
    }

    const forcedUppercase = new Set(["ac", "dc", "din", "ct", "kw", "kwh", "ah", "wc", "mppt", "wifi", "4g", "ip65", "rs485", "bms", "ev"]);
    const wordMap = new Map([
        ["deye", "Deye"],
        ["must", "MUST"],
        ["huawei", "Huawei"],
        ["solax", "Solax"],
        ["jinko", "Jinko"],
        ["trina", "Trina"],
        ["trinasolar", "Trina Solar"],
        ["canadian", "Canadian"],
        ["eastron", "Eastron"],
        ["veichi", "Veichi"],
        ["invt", "INVT"],
        ["sun2000", "SUN2000"],
        ["g12100", "G12100"],
        ["lp1600", "LP1600"],
        ["pv18", "PV18"],
        ["si23", "SI23"],
        ["ut673pv", "UT673PV"],
        ["ddsu666", "DDSU666"],
        ["dtsu666", "DTSU666"],
        ["sg04lp3", "SG04LP3"],
        ["sg03lp1", "SG03LP1"],
        ["ktl", "KTL"],
        ["m0", "M0"],
        ["m1", "M1"],
        ["m2", "M2"],
        ["m3", "M3"],
        ["x1", "X1"],
        ["x3", "X3"],
        ["wifi", "WiFi"],
        ["dongle", "Dongle"],
        ["lifepo", "LiFePO"],
        ["ohsol", "OHSOL"]
    ]);

    title = title
        .split(" ")
        .map((word) => {
            const lower = word.toLowerCase();
            if (wordMap.has(lower)) return wordMap.get(lower);
            if (forcedUppercase.has(lower)) return lower.toUpperCase();
            if (/^\d+[a-z]+$/i.test(word)) return word.toUpperCase();
            return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join(" ");

    if (isWeakImportedPhotoTitle(title)) {
        return getImportedPhotoFallbackTitle(type, source, index);
    }

    return truncate && title.length > 76 ? `${title.slice(0, 73).trim()}...` : title;
}

function buildImportedPhotoDescription(file, title, type) {
    const override = getImportedPhotoOverrides(file);
    const source = getImportedPhotoSource(file, type);
    const sourceNote = getImportedPhotoSourceNote(source);

    if (override?.description) return `${override.description} ${sourceNote}`;

    if (type === "Batterie") {
        return `${title} est une solution de stockage solaire pensee pour l'autonomie, le secours electrique et la stabilite de l'installation. ${sourceNote}`;
    }

    if (type === "Panneau") {
        return `${title} est un panneau photovoltaïque destine aux installations residentielles, agricoles ou professionnelles avec bon rendement. ${sourceNote}`;
    }

    if (type === "Onduleur") {
        return `${title} est un onduleur solaire adapte a la conversion, l'injection reseau ou le stockage selon le modele. ${sourceNote}`;
    }

    if (type === "Variateur") {
        return `${title} permet le pilotage de moteur ou de pompe avec une integration adaptee aux solutions solaires. ${sourceNote}`;
    }

    if (type === "Accessoire") {
        return `${title} est un accessoire de raccordement, de protection ou d'installation utile pour un systeme solaire complet. ${sourceNote}`;
    }

    if (type === "Mesure") {
        return `${title} sert a la mesure, la supervision ou au controle des performances electriques et energetiques. ${sourceNote}`;
    }

    if (type === "Thermique") {
        return `${title} est une solution thermique utilisant l'energie solaire pour la production d'eau chaude. ${sourceNote}`;
    }

    if (type === "Eclairage") {
        return `${title} est un equipement d'eclairage solaire autonome pour zones exterieures et sites isoles. ${sourceNote}`;
    }

    if (type === "Banniere") {
        return `${title} est un visuel promotionnel utilise pour mettre en avant une gamme ou une campagne produit. ${sourceNote}`;
    }

    return `${title} est un produit ajoute au catalogue VALOXY Services. ${sourceNote}`;
}

function stripImportedSourceNote(text) {
    return (text || "")
        .replace(/\s+(?:Nom repris du catalogue Special Energy\.|Nom aligne sur le catalogue Clean Energy\.|Nom integre au catalogue VALOXY Services\.)$/, "")
        .trim();
}

function getImportedProductCategory(title, meta, type) {
    const text = `${title} ${meta}`.toLowerCase();

    if (type === "Batterie") return "batteries";
    if (type === "Panneau") return "panneaux";
    if (type === "Variateur") return "variateurs";
    if (type === "Eclairage") return "eclairage";
    if (type === "Thermique") return "accessoires";
    if (type === "Mesure") return "accessoires";
    if (type === "Accessoire") {
        if (text.includes("coffret")) return "coffrets";
        return "accessoires";
    }

    return inferCategory(title, meta);
}

function isImportedProductUsable(file, index) {
    const type = inferImportedPhotoType(file);
    if (type === "Banniere") return false;

    const title = formatImportedPhotoTitle(file, index, { truncate: false });
    const source = getImportedPhotoSource(file, type);
    const fallbackTitle = getImportedPhotoFallbackTitle(type, source, index);
    const hasOverride = Boolean(getImportedPhotoOverrides(file)?.title);

    if (type === "Photo") return false;
    if (!hasOverride && title === fallbackTitle) return false;

    return true;
}

function buildImportedCatalogProduct(file, index) {
    if (!isImportedProductUsable(file, index)) return null;

    const type = inferImportedPhotoType(file);
    const source = getImportedPhotoSource(file, type);
    const title = formatImportedPhotoTitle(file, index, { truncate: false });
    const description = stripImportedSourceNote(buildImportedPhotoDescription(file, title, type));
    const brandLabel = inferBrand(title);
    const brandKey = mapBrandToFilterValue(brandLabel);
    const category = getImportedProductCategory(title, description, type);

    return {
        id: normaliseId(`imported-${source}-${title}-${index}`),
        title,
        image: file,
        gallery: [file],
        meta: description,
        price: "Prix sur demande",
        discount: "",
        badge: source,
        brand: brandLabel,
        brandKey,
        brandLabel,
        category,
        source
    };
}

function getImportedCatalogProducts() {
    const photos = Array.isArray(window.VALOXY_NEW_PHOTOS) ? window.VALOXY_NEW_PHOTOS : [];
    return photos
        .map((file, index) => buildImportedCatalogProduct(file, index))
        .filter(Boolean);
}

function dedupeProducts(products) {
    const seen = new Set();

    return products.filter((product) => {
        const key = normaliseId(product?.title || "");
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function buildDynamicProductCard(product, variant = "catalog") {
    const url = buildProductUrl(product);
    const rawBadge = product.badge || product.brandLabel || product.brand;
    const badge = rawBadge === "Special Energy" ? "VALOXY Services" : rawBadge || "VALOXY Services";
    const cardClass = variant === "home" ? "products__area--item" : "product-item shine";
    const searchClass = variant === "home"
        ? "fronty--btn primary btn--height-40-40"
        : "btn--height-40-40";
    const cartClass = variant === "home"
        ? "fronty--btn second btn--height-40-40 add-to-cart"
        : "btn--height-40-40 add-to-cart";
    const metaMarkup = variant === "home"
        ? `<p>${product.meta}</p>`
        : `<div class="product-meta">${product.meta}</div>`;

    return `
        <article class="${cardClass}" data-product-id="${product.id}" data-brand="${product.brandKey || "generic"}" data-brand-label="${product.brandLabel || product.brand || "VALOXY Services"}" data-category="${product.category || "panneaux"}">
            <div class="top">
                ${product.discount ? `<div class="discount">${product.discount}</div>` : ""}
                ${variant === "home" ? `<a href="${url}" class="media">` : ""}
                    <img src="${product.image}" alt="${product.title}">
                ${variant === "home" ? "</a>" : ""}
                <div class="float--actions">
                    <a href="${url}" class="${searchClass}"><i class="ri-search-line"></i></a>
                    <a href="#" class="${cartClass}"><i class="ri-shopping-cart-2-line"></i></a>
                </div>
            </div>
            <div class="content">
                <span class="product-badge">${badge}</span>
                <div class="price"><h4>${product.price || "Prix sur demande"}</h4></div>
                <h3>${product.title}</h3>
                ${metaMarkup}
            </div>
        </article>
    `;
}

function appendImportedProductsToGrid() {
    const container = document.getElementById("products-list");
    if (!container || container.dataset.importedMerged === "true") return;

    const existingTitles = new Set(
        Array.from(container.querySelectorAll(".product-item h3"))
            .map((node) => normaliseId(node.textContent))
            .filter(Boolean)
    );

    const importedProducts = getImportedCatalogProducts()
        .filter((product) => !existingTitles.has(normaliseId(product.title)));

    if (!importedProducts.length) return;

    container.insertAdjacentHTML(
        "beforeend",
        importedProducts.map((product) => buildDynamicProductCard(product, "catalog")).join("")
    );

    container.dataset.importedMerged = "true";
}

function renderMixedProductGrid() {
    const container = document.querySelector("[data-mixed-product-grid]");
    if (!container || container.dataset.rendered === "true") return;

    const currentProducts = Array.from(
        document.querySelectorAll("#products .products__area--item, #products .inverter-card")
    )
        .map((card) => extractProductData(card))
        .filter(Boolean)
        .map((product) => ({
            ...product,
            brandLabel: product.brand,
            brandKey: mapBrandToFilterValue(product.brand),
            badge: product.badge || product.brand || "VALOXY Services"
        }));

    const mixedProducts = dedupeProducts([...currentProducts, ...getImportedCatalogProducts()]);
    if (!mixedProducts.length) return;

    container.innerHTML = mixedProducts
        .map((product) => buildDynamicProductCard(product, "home"))
        .join("");

    container.dataset.rendered = "true";

    const count = container.closest(".new-photo-section")?.querySelector("[data-mixed-product-count]");
    if (count) {
        count.textContent = `${mixedProducts.length} produits`;
    }
}

function renderNewPhotoGalleries() {
    const galleries = document.querySelectorAll("[data-new-photo-gallery]");
    const photos = Array.isArray(window.VALOXY_NEW_PHOTOS) ? window.VALOXY_NEW_PHOTOS : [];

    if (!galleries.length || !photos.length) return;

    const cards = photos.map((file, index) => {
        const title = formatImportedPhotoTitle(file, index);
        const type = inferImportedPhotoType(file);
        const source = getImportedPhotoSource(file, type);
        const description = buildImportedPhotoDescription(file, title, type);
        return `
            <article class="new-photo-card">
                <a class="new-photo-card__link" href="${file}" target="_blank" rel="noopener">
                    <div class="new-photo-card__media">
                        <img src="${file}" alt="${title}" loading="lazy" decoding="async">
                    </div>
                    <div class="new-photo-card__content">
                        <div class="new-photo-card__badges">
                            <span class="product-badge">${type}</span>
                            <span class="product-badge product-badge--source">${source}</span>
                        </div>
                        <h3>${title}</h3>
                        <p>${description}</p>
                    </div>
                </a>
            </article>
        `;
    }).join("");

    galleries.forEach((gallery) => {
        gallery.innerHTML = cards;
        const count = gallery.closest(".new-photo-section")?.querySelector("[data-new-photo-count]");
        if (count) {
            count.textContent = `${photos.length} photos`;
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    renderNewPhotoGalleries();
    appendImportedProductsToGrid();
    renderMixedProductGrid();
    initSwipers();
    initDrawers();
    initSearchToggle();
    initCartEvents();
    hydrateProductLinks();
    initProductDetails();
    initProductSearch();
    injectProductTrust();
    injectProductBranding();
    renderDedicatedProductPage();
    renderCart();
    initCategoryFiltering();
    filterProducts();
});

window.filterProducts = filterProducts;


