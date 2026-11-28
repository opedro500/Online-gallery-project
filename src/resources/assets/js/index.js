var swiper = new Swiper(".mySwiper", {
    loop: true,
    grabCursor: true,
    autoplay: {
        delay: 7000,
    },
    navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
    }
});

async function loadComponent(elementId, path) {
    try {
        const response = await fetch(path);
        if (response.ok) {
            const html = await response.text();
            document.getElementById(elementId).innerHTML = html;
        }
    } catch (error) {
        console.error(`Erro ao carregar o componente ${path}:`, error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadComponent('header-container', '/components/header.html');
    loadComponent('footer-container', '/components/footer.html');
});