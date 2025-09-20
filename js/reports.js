class Reports {
    async init() {
        try {
            const res = await fetch('/api/metrics.php');
            if (!res.ok) throw new Error('HTTP ' + res.status);
            this.data = await res.json();
            if (this.data.error) throw new Error(this.data.error);

            this.renderBarChart();
            this.renderLineChart();
            this.renderTable();
            this.bindDownload();
        } catch (err) {
            console.error('Ошибка загрузки отчётов:', err);
            document.body.innerHTML = `<div class="error">Ошибка: ${err.message}</div>`;
        }
    }

    renderBarChart() {
        const canvas = document.getElementById('barChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const cats = Object.keys(this.data.by_category);
        if (cats.length === 0) {
            ctx.fillStyle = '#333';
            ctx.font = '18px Arial';
            ctx.fillText('Нет данных для отображения', 20, 50);
            return;
        }

        const counts = cats.map(c => this.data.by_category[c].count);
        const maxCount = Math.max(...counts);

        // Параметры графика
        const padding = 50;
        const barWidth = 40;
        const gap = 20;
        const chartHeight = canvas.height - 2 * padding;
        const chartWidth = canvas.width - 2 * padding;

        // Очистка
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Заголовок
        ctx.fillStyle = '#333';
        ctx.font = '18px Arial';
        ctx.fillText('Товаров по категориям', padding, 30);

        // Ось Y — подписи
        ctx.font = '12px Arial';
        for (let i = 0; i <= maxCount; i += Math.ceil(maxCount / 5)) {
            const y = canvas.height - padding - (i / maxCount) * chartHeight;
            ctx.fillText(i, padding - 30, y + 5);
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(canvas.width - padding, y);
            ctx.strokeStyle = '#eee';
            ctx.stroke();
        }

        // Столбцы
        cats.forEach((cat, i) => {
            const x = padding + i * (barWidth + gap);
            const barHeight = (counts[i] / maxCount) * chartHeight;
            const y = canvas.height - padding - barHeight;

            // Столбец
            ctx.fillStyle = '#4a90e2';
            ctx.fillRect(x, y, barWidth, barHeight);

            // Значение сверху
            ctx.fillStyle = '#333';
            ctx.fillText(counts[i], x + barWidth / 2 - 5, y - 10);

            // Подпись категории снизу
            ctx.save();
            ctx.translate(x + barWidth / 2, canvas.height - padding + 20);
            ctx.rotate(-Math.PI / 6); // наклон текста
            ctx.fillText(cat, 0, 0);
            ctx.restore();
        });
    }

    renderLineChart() {
        const canvas = document.getElementById('lineChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const cats = Object.keys(this.data.by_category);
        if (cats.length === 0) {
            ctx.fillStyle = '#333';
            ctx.font = '18px Arial';
            ctx.fillText('Нет данных для отображения', 20, 50);
            return;
        }

        const medians = cats.map(c => this.data.by_category[c].median_price);
        const avgs = cats.map(c => this.data.by_category[c].avg_price);
        const allValues = [...medians, ...avgs];
        const maxVal = Math.max(...allValues) * 1.1; // 10% запаса

        // Параметры
        const padding = 60;
        const chartHeight = canvas.height - 2 * padding;
        const chartWidth = canvas.width - 2 * padding;

        // Ширина пары столбцов + отступ
        const groupWidth = 80; // ширина группы (медиана + среднее)
        const barWidth = 30;   // ширина одного столбца
        const gap = 40;        // отступ между группами

        // Максимальное количество групп, что поместится
        const maxGroups = Math.floor(chartWidth / (groupWidth + gap));
        const stepX = groupWidth + gap;

        // Очистка
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Заголовок
        ctx.fillStyle = '#333';
        ctx.font = '18px Arial';
        ctx.fillText('Медианная vs Средняя цена по категориям', padding, 30);

        // Ось Y — подписи и сетка
        ctx.font = '12px Arial';
        for (let i = 0; i <= 5; i++) {
            const val = Math.round((maxVal / 5) * i);
            const y = canvas.height - padding - (val / maxVal) * chartHeight;
            ctx.fillText(val.toLocaleString() + '₽', padding - 60, y + 5);
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(canvas.width - padding, y);
            ctx.strokeStyle = '#eee';
            ctx.stroke();
        }

        // Рисуем столбцы
        cats.forEach((cat, i) => {
            // Позиция группы
            const x = padding + i * stepX;

            // Медиана (красный)
            const medianHeight = (medians[i] / maxVal) * chartHeight;
            const medianY = canvas.height - padding - medianHeight;
            ctx.fillStyle = '#e74c3c';
            ctx.fillRect(x, medianY, barWidth, medianHeight);

            // Подпись значения медианы
            ctx.fillStyle = '#333';
            ctx.fillText(Math.round(medians[i]).toLocaleString(), x, medianY - 10);

            // Среднее (синий) — рядом
            const avgHeight = (avgs[i] / maxVal) * chartHeight;
            const avgY = canvas.height - padding - avgHeight;
            ctx.fillStyle = '#3498db';
            ctx.fillRect(x + barWidth + 5, avgY, barWidth, avgHeight);

            // Подпись значения среднего
            ctx.fillStyle = '#333';
            ctx.fillText(Math.round(avgs[i]).toLocaleString(), x + barWidth + 5, avgY - 10);

            // Подпись категории (под столбцами)
            ctx.save();
            ctx.translate(x + barWidth + 5, canvas.height - padding + 25);
            ctx.rotate(-Math.PI / 6);
            ctx.fillText(cat, 0, 0);
            ctx.restore();
        });

        // Легенда
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(canvas.width - 150, 40, 15, 15);
        ctx.fillStyle = '#333';
        ctx.fillText('Медиана', canvas.width - 130, 52);

        ctx.fillStyle = '#3498db';
        ctx.fillRect(canvas.width - 150, 65, 15, 15);
        ctx.fillStyle = '#333';
        ctx.fillText('Среднее', canvas.width - 130, 77);
    }

    renderTable() {
        const container = document.getElementById('data-table');
        if (!container || !this.data.by_category) return;

        let html = `
            <table border="1" cellpadding="10" style="border-collapse: collapse; margin-top: 20px; width: 100%;">
                <thead>
                    <tr>
                        <th>Категория</th>
                        <th>Кол-во</th>
                        <th>Медиана</th>
                        <th>Среднее</th>
                        <th>% в наличии</th>
                    </tr>
                </thead>
                <tbody>
        `;

        Object.entries(this.data.by_category).forEach(([cat, d]) => {
            html += `
                <tr>
                    <td>${cat}</td>
                    <td>${d.count}</td>
                    <td>${Math.round(d.median_price)} ₽</td>
                    <td>${Math.round(d.avg_price)} ₽</td>
                    <td>${d.in_stock_percent}%</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            <p><strong>Общий % товаров в наличии:</strong> ${this.data.overall_in_stock_percent}%</p>
        `;

        container.innerHTML = html;
    }

    bindDownload() {
        const btn = document.getElementById('download-json');
        if (!btn) return;

        btn.addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'report.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Reports().init();
});