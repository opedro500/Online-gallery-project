(function initNatalartPopup() {
    if (window.NatalartPopup) return;

    function ensureStyles() {
        if (document.getElementById('natalart-popup-styles')) return;
        const style = document.createElement('style');
        style.id = 'natalart-popup-styles';
        style.textContent = `
            .natalart-popup-backdrop {
                position: fixed;
                inset: 0;
                background-color: rgba(18, 18, 23, 0.65);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                z-index: 3000;
                animation: natalartPopupFadeIn 0.15s ease-out;
            }
            @keyframes natalartPopupFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            .natalart-popup-box {
                background-color: var(--color-light-100, #F7F8FA);
                border: 2px solid var(--color-blue-800, #121217);
                width: 100%;
                max-width: 440px;
                color: var(--color-blue-800, #121217);
                font-family: 'Poppins', sans-serif;
                box-shadow: 0 12px 32px rgba(18, 18, 23, 0.25);
                overflow: hidden;
            }
            .natalart-popup-accent {
                height: 5px;
                width: 100%;
                background-color: var(--color-blue-800, #121217);
            }
            .natalart-popup-accent.warning { background-color: var(--color-yellow-500, #bda93b); }
            .natalart-popup-accent.error,
            .natalart-popup-accent.danger { background-color: #c62828; }
            .natalart-popup-accent.success { background-color: #2e7d32; }
            .natalart-popup-body {
                padding: 24px 26px 22px;
                display: flex;
                flex-direction: column;
                gap: 14px;
            }
            .natalart-popup-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                border-bottom: 1px solid var(--color-light-500, #cacbcc);
                padding-bottom: 10px;
            }
            .natalart-popup-title {
                font-size: 1.15rem;
                font-weight: 600;
                margin: 0;
            }
            .natalart-popup-close {
                background: transparent;
                border: none;
                font-size: 1.4rem;
                line-height: 1;
                cursor: pointer;
                color: var(--color-blue-800, #121217);
            }
            .natalart-popup-message {
                font-size: 0.95rem;
                line-height: 1.55;
                white-space: pre-line;
                margin: 0;
            }
            .natalart-popup-actions {
                display: flex;
                justify-content: flex-end;
                gap: 10px;
                flex-wrap: wrap;
                margin-top: 6px;
            }
            .natalart-popup-btn {
                padding: 10px 18px;
                font-family: 'Poppins', sans-serif;
                font-size: 0.9rem;
                font-weight: 500;
                cursor: pointer;
                border: 1px solid var(--color-blue-800, #121217);
                text-decoration: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .natalart-popup-btn.primary {
                background-color: var(--color-blue-800, #121217);
                color: var(--color-light-100, #F7F8FA);
            }
            .natalart-popup-btn.secondary {
                background-color: var(--color-light-400, #E8E9EB);
                color: var(--color-blue-800, #121217);
            }
            .natalart-popup-btn.danger {
                background-color: #c62828;
                border-color: #c62828;
                color: #ffffff;
            }
        `;
        document.head.appendChild(style);
    }

    function openPopup({
        title = 'Aviso',
        message = '',
        type = 'info',
        confirmText = 'Entendi',
        cancelText = null,
        danger = false,
        actionLink = null
    }) {
        ensureStyles();

        return new Promise((resolve) => {
            const backdrop = document.createElement('div');
            backdrop.className = 'natalart-popup-backdrop';
            backdrop.setAttribute('role', 'dialog');
            backdrop.setAttribute('aria-modal', 'true');

            const box = document.createElement('div');
            box.className = 'natalart-popup-box';

            const accent = document.createElement('div');
            accent.className = `natalart-popup-accent ${danger ? 'danger' : type}`;

            const body = document.createElement('div');
            body.className = 'natalart-popup-body';

            const header = document.createElement('div');
            header.className = 'natalart-popup-header';

            const heading = document.createElement('h3');
            heading.className = 'natalart-popup-title';
            heading.textContent = title;

            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'natalart-popup-close';
            closeBtn.innerHTML = '&times;';
            closeBtn.setAttribute('aria-label', 'Fechar');

            header.appendChild(heading);
            header.appendChild(closeBtn);

            const msg = document.createElement('p');
            msg.className = 'natalart-popup-message';
            msg.textContent = message;

            const actions = document.createElement('div');
            actions.className = 'natalart-popup-actions';

            let settled = false;
            function finish(result) {
                if (settled) return;
                settled = true;
                document.removeEventListener('keydown', onKeyDown);
                backdrop.remove();
                resolve(result);
            }

            function onKeyDown(e) {
                if (e.key === 'Escape') {
                    finish(false);
                }
            }

            if (cancelText) {
                const cancelBtn = document.createElement('button');
                cancelBtn.type = 'button';
                cancelBtn.className = 'natalart-popup-btn secondary';
                cancelBtn.textContent = cancelText;
                cancelBtn.addEventListener('click', () => finish(false));
                actions.appendChild(cancelBtn);
            }

            if (actionLink && actionLink.href && actionLink.label) {
                const linkEl = document.createElement('a');
                linkEl.className = 'natalart-popup-btn secondary';
                linkEl.href = actionLink.href;
                linkEl.textContent = actionLink.label;
                actions.appendChild(linkEl);
            }

            const okBtn = document.createElement('button');
            okBtn.type = 'button';
            okBtn.className = `natalart-popup-btn ${danger ? 'danger' : 'primary'}`;
            okBtn.textContent = confirmText;
            okBtn.addEventListener('click', () => finish(true));
            actions.appendChild(okBtn);

            closeBtn.addEventListener('click', () => finish(false));
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) finish(false);
            });
            document.addEventListener('keydown', onKeyDown);

            body.appendChild(header);
            body.appendChild(msg);
            body.appendChild(actions);
            box.appendChild(accent);
            box.appendChild(body);
            backdrop.appendChild(box);
            document.body.appendChild(backdrop);

            okBtn.focus();
        });
    }

    window.NatalartPopup = {
        alert(options) {
            if (typeof options === 'string') {
                return openPopup({ message: options });
            }
            return openPopup({
                title: options.title || 'Aviso',
                message: options.message || '',
                type: options.type || 'info',
                confirmText: options.okText || 'Entendi',
                actionLink: options.actionLink || null
            });
        },
        confirm(options) {
            if (typeof options === 'string') {
                return openPopup({
                    title: 'Confirmação',
                    message: options,
                    confirmText: 'Confirmar',
                    cancelText: 'Cancelar'
                });
            }
            return openPopup({
                title: options.title || 'Confirmação',
                message: options.message || '',
                type: options.type || (options.danger ? 'danger' : 'warning'),
                confirmText: options.confirmText || 'Confirmar',
                cancelText: options.cancelText || 'Cancelar',
                danger: Boolean(options.danger)
            });
        }
    };
})();
