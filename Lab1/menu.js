"use strict";

const siteHeader = document.querySelector("header");
const siteNavigation = siteHeader.querySelector("nav");
const menuButton = document.createElement("button");

siteNavigation.id = "site-menu";
menuButton.type = "button";
menuButton.className = "menu-toggle";
menuButton.textContent = "Меню";
menuButton.setAttribute("aria-controls", siteNavigation.id);
menuButton.setAttribute("aria-expanded", "false");
siteHeader.insertBefore(menuButton, siteNavigation);
siteHeader.classList.add("menu-ready");

menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
});

document.addEventListener("click", (event) => {
    if (!siteHeader.contains(event.target)) {
        menuButton.setAttribute("aria-expanded", "false");
    }
});

siteHeader.addEventListener("focusout", (event) => {
    if (!siteHeader.contains(event.relatedTarget)) {
        menuButton.setAttribute("aria-expanded", "false");
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.focus();
    }
});

window.matchMedia("(max-width: 820px)").addEventListener("change", () => {
    menuButton.setAttribute("aria-expanded", "false");
});
