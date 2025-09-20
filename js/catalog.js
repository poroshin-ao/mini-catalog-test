class Catalog {
    constructor() {
        this.products = [];
        this.filtered = [];
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.filters = {
            q: '',
            cat: '',
            min: '',
            max: '',
            inStock: false,
            sort: 'default'
        };
        this.init();
        window.catalog = this;
    }

    async init() {
        await this.loadProducts();
        this.restoreStateFromURL();
        this.renderCategories();
        this.bindEvents();
        this.applyFilters();
    }

    async loadProducts() {
        const res = await fetch('/api/products.json');
        this.products = await res.json();
    }

    restoreStateFromURL() {
        const url = new URL(window.location);
        this.filters.q = url.searchParams.get('q') || '';
        this.filters.cat = url.searchParams.get('cat') || '';
        this.filters.min = url.searchParams.get('min') || '';
        this.filters.max = url.searchParams.get('max') || '';
        this.filters.inStock = url.searchParams.get('inStock') === '1';
        this.filters.sort = url.searchParams.get('sort') || 'default';
        this.currentPage = parseInt(url.searchParams.get('page')) || 1;

        document.querySelector('.filters__search').value = this.filters.q;
        document.querySelector('.filters__category').value = this.filters.cat;
        document.querySelector('.filters__min').value = this.filters.min;
        document.querySelector('.filters__max').value = this.filters.max;
        document.querySelector('.filters__in-stock').checked = this.filters.inStock;
        document.querySelector('.filters__sort').value = this.filters.sort;
    }

    updateURL() {
        const params = new URLSearchParams();
        Object.keys(this.filters).forEach(key => {
            if (this.filters[key] || this.filters[key] === 0) {
                params.set(key, this.filters[key]);
            }
        });
        if (this.currentPage > 1) params.set('page', this.currentPage);
        history.replaceState(null, '', `?${params.toString()}`);
    }

    bindEvents() {
        let searchTimeout;
        document.querySelector('.filters__search').addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                this.filters.q = e.target.value;
                this.currentPage = 1;
                this.applyFilters();
            }, 300);
        });

        document.querySelector('.filters__category').addEventListener('change', (e) => {
            this.filters.cat = e.target.value;
            this.currentPage = 1;
            this.applyFilters();
        });

        document.querySelector('.filters__min').addEventListener('change', (e) => {
            this.filters.min = e.target.value;
            this.currentPage = 1;
            this.applyFilters();
        });

        document.querySelector('.filters__max').addEventListener('change', (e) => {
            this.filters.max = e.target.value;
            this.currentPage = 1;
            this.applyFilters();
        });

        document.querySelector('.filters__in-stock').addEventListener('change', (e) => {
            this.filters.inStock = e.target.checked;
            this.currentPage = 1;
            this.applyFilters();
        });

        document.querySelector('.filters__sort').addEventListener('change', (e) => {
            this.filters.sort = e.target.value;
            this.applyFilters();
        });

        document.querySelector('.pagination__prev').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.applyFilters();
            }
        });

        document.querySelector('.pagination__next').addEventListener('click', () => {
            const totalPages = Math.ceil(this.filtered.length / this.itemsPerPage);
            if (this.currentPage < totalPages) {
                this.currentPage++;
                this.applyFilters();
            }
        });
    }

    applyFilters() {
        this.filtered = this.products.filter(product => {
            if (this.filters.q && !product.name.toLowerCase().includes(this.filters.q.toLowerCase())) return false;
            if (this.filters.cat && product.category !== this.filters.cat) return false;
            if (this.filters.min && parseFloat(product.price) < parseFloat(this.filters.min)) return false;
            if (this.filters.max && parseFloat(product.price) > parseFloat(this.filters.max)) return false;
            if (this.filters.inStock && product.stock <= 0) return false;
            return true;
        });

        this.sortProducts();
        this.renderProducts();
        this.updateURL();

        if (typeof Comparison !== 'undefined' && typeof Comparison.syncCheckboxes === 'function') {
            Comparison.syncCheckboxes();
        }
    }

    sortProducts() {
        const sort = this.filters.sort;
        this.filtered.sort((a, b) => {
            if (sort === 'price_asc') return a.price - b.price;
            if (sort === 'price_desc') return b.price - a.price;
            if (sort === 'rating_desc') return b.rating - a.rating;
            if (sort === 'date_desc') return new Date(b.created_at) - new Date(a.created_at);
            return 0;
        });
    }

    renderCategories() {
        const categories = [...new Set(this.products.map(p => p.category))];
        const select = document.querySelector('.filters__category');
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            select.appendChild(option);
        });
    }

    renderProducts() {
        const start = (this.currentPage - 1) * this.itemsPerPage;
        const end = start + this.itemsPerPage;
        const pageItems = this.filtered.slice(start, end);
        const container = document.querySelector('.products-grid');
        container.innerHTML = pageItems.map(product => this.renderProductCard(product)).join('');

        const totalPages = Math.ceil(this.filtered.length / this.itemsPerPage);
        document.querySelector('.pagination__prev').disabled = this.currentPage <= 1;
        document.querySelector('.pagination__next').disabled = this.currentPage >= totalPages;
        document.querySelector('.pagination__info').textContent = `Страница ${this.currentPage} из ${totalPages || 1}`;

        this.initComparison();
    }

    renderProductCard(product) {
        const badges = this.getBadges(product);
        const badgeHtml = badges.map(b => `<span class="badge badge--${b.type}">${b.text}</span>`).join('');

        return `
            <article class="product-card" data-id="${product.id}">
                <img class="product-card__image" src="${product.image || '/images/placeholder.jpg'}" alt="${product.name}" onerror="this.src='/images/placeholder.jpg'">
                <h3 class="product-card__title">${product.name}</h3>
                <div class="product-card__badges">${badgeHtml}</div>
                <div class="product-card__price">${Number(product.price).toLocaleString('ru-RU')} ₽</div>
                <div class="product-card__rating">⭐ ${product.rating} (${product.reviews_count || 0})</div>
                <div class="product-card__stock">${product.stock > 0 ? `В наличии: ${product.stock} шт` : 'Нет в наличии'}</div>
                <label class="product-card__compare">
                    <input type="checkbox" data-id="${product.id}"> Сравнить
                </label>
            </article>
        `;
    }

    getBadges(product) {
        const badges = [];
        const now = new Date();
        const created = new Date(product.created_at);
        const daysDiff = Math.floor((now - created) / (1000 * 60 * 60 * 24));

        if (daysDiff <= 30) {
            badges.push({ type: 'new', text: 'Новинка' });
        }
        if (product.rating >= 4.7 && (product.reviews_count || 0) >= 50) {
            badges.push({ type: 'top', text: 'Топ' });
        }
        if (product.stock <= 3 && product.stock > 0) {
            badges.push({ type: 'last', text: 'Последние' });
        }

        // Выгодно: цена ниже медианы по категории на 15%
        const categoryProducts = this.products.filter(p => p.category === product.category);
        const prices = categoryProducts.map(p => p.price).sort((a, b) => a - b);
        const mid = Math.floor(prices.length / 2);
        const median = prices.length % 2 !== 0 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
        const threshold = median * 0.85;

        if (product.price <= threshold) {
            badges.push({ type: 'deal', text: 'Выгодно' });
        }

        return badges.slice(0, 2);
    }

    initComparison() {
        document.querySelectorAll('.product-card__compare input[type="checkbox"]').forEach(checkbox => {
            checkbox.removeEventListener('change', this.handleCompareCheckbox);

            checkbox.addEventListener('change', (e) => {
                const id = e.target.dataset.id;
                const product = this.products.find(p => String(p.id) === String(id));
                if (!product) return;

                if (e.target.checked) {
                    Comparison.add(product);
                } else {
                    Comparison.remove(id);
                }
            });
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Catalog();
});