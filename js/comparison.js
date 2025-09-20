/**
 * Модуль сравнения товаров
 * Хранит выбранные товары в localStorage, рендерит таблицу сравнения
 */
class Comparison {
    static STORAGE_KEY = 'comparedProducts';
    static get() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    }

    static save(products) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(products));
    }

    static add(product) {
        let products = this.get();

        // Проверка: не больше 4 товаров
        if (products.length >= 4) {
            Comparison.syncCheckboxes();
            return;
        }

        if (!products.some(p => p.id == product.id)) {
            products.push(product);
            this.save(products);
            this.render();
        }
    }

    static remove(id) {
        let products = this.get().filter(p => p.id != id);
        this.save(products);
        this.render();
    }

    static clear() {
        localStorage.removeItem(this.STORAGE_KEY);
        this.render();
    }

    static render() {
        const container = document.getElementById('comparison-container');
        if (!container) return;

        const products = this.get();

        // Рендерим таблицу
        if (products.length === 0) {
            container.innerHTML = '';
        } else {
            let html = `
            <section class="comparison">
                <h2>Сравнение (${products.length}/4)</h2>
                <table class="comparison-table">
                    <thead>
                        <tr>
                            <th>Характеристика</th>
                            ${products.map(p => `<th>${this.escapeHtml(p.name)}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Цена</td>
                            ${products.map(p => `<td>${Number(p.price).toLocaleString('ru-RU')} ₽</td>`).join('')}
                        </tr>
                        <tr>
                            <td>Рейтинг</td>
                            ${products.map(p => `<td> ${p.rating.toFixed(1)}</td>`).join('')}
                        </tr>
                        <tr>
                            <td>Наличие</td>
                            ${products.map(p => `<td>${p.stock > 0 ? ' В наличии' : ' Нет'}</td>`).join('')}
                        </tr>
                        <tr>
                            <td>Категория</td>
                            ${products.map(p => `<td>${this.escapeHtml(p.category)}</td>`).join('')}
                        </tr>
                    </tbody>
                </table>
                <button class="btn-clear" onclick="Comparison.clear()">Очистить сравнение</button>
            </section>
        `;
            container.innerHTML = html;
        }

        this.syncCheckboxes();
    }

    static syncCheckboxes() {
        const compared = this.get(); // Получаем текущий список
        const checkboxes = document.querySelectorAll('.product-card__compare input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            const id = checkbox.dataset.id;
            checkbox.checked = compared.some(p => String(p.id) === String(id));
        });
    }

    static escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('comparison-container')) {
        Comparison.render();
    }
});