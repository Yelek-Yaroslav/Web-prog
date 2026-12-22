document.addEventListener('DOMContentLoaded', async () => {
    const infoEl = document.getElementById('profile-info');
    const ordersEl = document.getElementById('profile-orders');
    if (!infoEl || !ordersEl) return;

    const user = await Store.getCurrentUser();
    if (!user) {
        window.location.href = 'auth.html';
        return;
    }

    const e = Store.escapeHtml;
    const initials = (user.full_name || user.login || 'U').trim().charAt(0).toUpperCase();

    infoEl.innerHTML = `
        <div class="profile-avatar">${e(initials)}</div>
        <div class="profile-name">${e(user.full_name)}</div>
        <span class="profile-role">${user.role === 'admin' ? 'Адміністратор' : 'Покупець'}</span>
        <div class="profile-details">
            <div><span>Логін:</span> ${e(user.login)}</div>
            <div><span>Email:</span> ${e(user.email)}</div>
            <div><span>Телефон:</span> ${e(user.phone || 'Не вказано')}</div>
        </div>
        ${user.role === 'admin' ? '<a href="admin.html" class="btn btn-primary btn-block" style="margin-bottom: 10px;">Адмін-панель</a>' : ''}
        <button type="button" id="logout-btn" class="btn btn-outline btn-block">Вийти</button>
    `;

    document.getElementById('logout-btn').addEventListener('click', async () => {
        await Store.api('api/auth.php?action=logout', { method: 'POST' });
        window.location.href = 'index.html';
    });

    try {
        const data = await Store.api('api/orders.php');
        const orders = data.orders || [];

        if (!orders.length) {
            ordersEl.innerHTML = '<div class="empty-state"><h3>У вас ще немає замовлень</h3><p><a href="catalog.html" class="btn-link">Перейти до каталогу</a></p></div>';
            return;
        }

        ordersEl.innerHTML = orders.map((order) => `
            <article class="order-card">
                <div class="order-card-header">
                    <div>
                        <span class="order-id">Замовлення №${order.id}</span>
                        <div class="order-date">${Store.formatDate(order.created_at)}</div>
                    </div>
                    <span class="status-badge status-${e(order.status)}">${e(Store.statusLabel(order.status))}</span>
                </div>
                <ul class="order-items-mini">
                    ${order.items.map((item) => `
                        <li>
                            <span>${e(item.product_name)} × ${item.quantity}</span>
                            <span>${Store.formatPrice(item.unit_price * item.quantity)}</span>
                        </li>
                    `).join('')}
                </ul>
                <div class="order-card-footer">
                    <span>Доставка: ${e(order.delivery_address)}</span>
                    <strong>${Store.formatPrice(order.total_amount)}</strong>
                </div>
            </article>
        `).join('');
    } catch (error) {
        ordersEl.innerHTML = `<div class="empty-state">${Store.escapeHtml(error.message)}</div>`;
    }
});
