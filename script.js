"use strict";

(function () {
    const WHATSAPP_NUMBER = "256707912664";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.documentElement.classList.add("js");

    function initMenu() {
        const toggle = document.querySelector(".menu-toggle");
        const nav = document.getElementById("site-nav");
        if (!toggle || !nav) return;

        function setOpen(open) {
            nav.classList.toggle("open", open);
            toggle.setAttribute("aria-expanded", String(open));
            toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        }

        toggle.addEventListener("click", function () {
            setOpen(!nav.classList.contains("open"));
        });
        nav.addEventListener("click", function (event) {
            if (event.target.closest("a")) setOpen(false);
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") setOpen(false);
        });
        document.addEventListener("click", function (event) {
            if (!event.target.closest(".site-header")) setOpen(false);
        });
        window.matchMedia("(min-width: 901px)").addEventListener("change", function (event) {
            if (event.matches) setOpen(false);
        });
    }

    function initBackToTop() {
        const button = document.querySelector(".back-to-top");
        if (!button) return;

        window.addEventListener("scroll", function () {
            button.classList.toggle("show", window.scrollY > 600);
        }, { passive: true });

        button.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        });
    }

    function initProductFilter() {
        const bar = document.querySelector(".filter-bar");
        if (!bar) return;

        const cards = document.querySelectorAll("#productGrid .product-card");
        const buttons = bar.querySelectorAll(".filter-btn");
        const count = document.getElementById("filterCount");
        const types = Array.from(buttons, function (button) { return button.dataset.filter; });

        function apply(type) {
            let shown = 0;
            cards.forEach(function (card) {
                const match = type === "all" || card.dataset.category === type;
                card.hidden = !match;
                if (match) shown++;
            });
            buttons.forEach(function (button) {
                const active = button.dataset.filter === type;
                button.classList.toggle("active", active);
                button.setAttribute("aria-pressed", String(active));
            });
            count.textContent = "Showing " + shown + (shown === 1 ? " product" : " products");
        }

        bar.addEventListener("click", function (event) {
            const button = event.target.closest(".filter-btn");
            if (!button) return;
            apply(button.dataset.filter);
            try {
                const type = button.dataset.filter;
                history.replaceState(null, "", type === "all" ? location.pathname + location.search : "#" + type);
            } catch (error) { /* the address bar is left as it is */ }
        });

        // products.html#cakes opens with the cakes filter already selected
        const fromLink = location.hash.slice(1);
        apply(types.includes(fromLink) ? fromLink : "all");
    }

    function initRouteStatus() {
        const status = document.getElementById("routeStatus");
        if (!status) return;

        const today = new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            timeZone: "Africa/Kampala"
        }).format(new Date());

        if (today === "Sunday") {
            status.textContent = "Today is Sunday: route sales do not run today. They start again on Monday.";
            status.classList.add("off");
        } else {
            status.textContent = "Today is " + today + ": our route sales are running today.";
        }
    }

    function initContactForm() {
        const form = document.getElementById("contactForm");
        if (!form) return;

        const nameField = document.getElementById("name");
        const phoneField = document.getElementById("phone");
        const topicField = document.getElementById("topic");
        const messageField = document.getElementById("message");
        const submitButton = form.querySelector(".submit-button");
        const submitLabel = submitButton.textContent;
        const whatsappButton = document.getElementById("waFormBtn");
        const status = document.getElementById("formStatus");
        const fields = [nameField, phoneField, topicField, messageField];

        form.noValidate = true;

        // contact.html?topic=Place%20an%20order pre-selects that topic
        const wanted = new URLSearchParams(window.location.search).get("topic");
        if (wanted) {
            Array.from(topicField.options).forEach(function (option) {
                if (option.textContent.trim().toLowerCase() === wanted.toLowerCase()) {
                    topicField.value = option.value || option.textContent.trim();
                }
            });
        }

        // FormSubmit needs a full web address to send visitors back to our thank-you page
        if (window.location.protocol === "http:" || window.location.protocol === "https:") {
            const next = document.createElement("input");
            next.type = "hidden";
            next.name = "_next";
            next.value = new URL("thanks.html", window.location.href).href;
            form.appendChild(next);
        }

        const counter = document.createElement("span");
        counter.className = "char-count";
        messageField.insertAdjacentElement("afterend", counter);

        function updateCounter() {
            counter.textContent = messageField.value.length + " / " + messageField.maxLength;
        }
        messageField.addEventListener("input", updateCounter);
        updateCounter();

        function clearError(field) {
            const old = document.getElementById(field.id + "Error");
            if (old) old.remove();
            field.classList.remove("invalid");
            field.removeAttribute("aria-invalid");
            field.removeAttribute("aria-describedby");
        }

        function showError(field, text) {
            clearError(field);
            const error = document.createElement("p");
            error.className = "field-error";
            error.id = field.id + "Error";
            error.textContent = text;
            (field === messageField ? counter : field).insertAdjacentElement("afterend", error);
            field.classList.add("invalid");
            field.setAttribute("aria-invalid", "true");
            field.setAttribute("aria-describedby", error.id);
        }

        fields.forEach(function (field) {
            field.addEventListener("input", function () { clearError(field); });
            field.addEventListener("change", function () { clearError(field); });
        });

        // Accept Ugandan MTN/Airtel-style 07 or 03 numbers with or without country code.
        function phoneIsValid(value) {
            return /^(?:\+?256|0)[37]\d{8}$/.test(value.replace(/[\s\-()]/g, ""));
        }

        function formIsValid() {
            let firstBad = null;

            function fail(field, text) {
                showError(field, text);
                if (!firstBad) firstBad = field;
            }

            if (nameField.value.trim().length < 2) fail(nameField, "Please enter your name.");
            if (!phoneIsValid(phoneField.value)) fail(phoneField, "Please enter a valid phone number, for example 0707 912 664.");
            if (topicField.value === "") fail(topicField, "Please choose what we can help you with.");
            if (messageField.value.trim().length < 10) fail(messageField, "Please write at least 10 characters.");

            if (firstBad) {
                firstBad.focus();
                return false;
            }
            return true;
        }

        form.addEventListener("submit", function (event) {
            if (!formIsValid()) {
                event.preventDefault();
                return;
            }
            submitButton.disabled = true;
            submitButton.textContent = "Sending...";
        });

        // the browser's back button can bring the page back with the button still disabled
        window.addEventListener("pageshow", function (event) {
            if (event.persisted) {
                submitButton.disabled = false;
                submitButton.textContent = submitLabel;
            }
        });

        if (whatsappButton) {
            whatsappButton.addEventListener("click", function () {
                if (!formIsValid()) return;

                const text = [
                    "Hello Yummy Crust Bakers,",
                    "",
                    "Name: " + nameField.value.trim(),
                    "Phone: " + phoneField.value.trim(),
                    "About: " + topicField.value,
                    "Message: " + messageField.value.trim()
                ].join("\n");

                const link = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
                window.open(link, "_blank", "noopener");
                status.innerHTML = 'WhatsApp is opening with your message. If nothing opens, <a href="' + link + '" target="_blank" rel="noopener noreferrer">tap here</a>.';
            });
        }
    }

    // a product photo that fails to load shows the logo instead of a broken-image icon
    function initImageFallback() {
        function fix(img) {
            if (img.dataset.fallback || !img.closest(".product-image")) return;
            img.dataset.fallback = "true";
            img.classList.add("missing");
            img.src = "images/logo.png";
        }

        document.addEventListener("error", function (event) {
            if (event.target instanceof HTMLImageElement) fix(event.target);
        }, true);

        document.querySelectorAll(".product-image img").forEach(function (img) {
            if (img.complete && img.naturalWidth === 0 && img.currentSrc) fix(img);
        });
    }

    function initScrollReveal() {
        if (!("IntersectionObserver" in window) || reduceMotion) return;

        const targets = document.querySelectorAll(
            ".section-heading, .feature-grid, .product-grid, .location-layout, .outlets, .outlet-panel, .routes, .contact-layout, .story, .products-cta"
        );
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: "0px 0px -30px 0px" });

        targets.forEach(function (element) {
            element.classList.add("reveal");
            observer.observe(element);
        });
    }

    function initFooterYear() {
        const year = document.getElementById("year");
        if (year) year.textContent = new Date().getFullYear();
    }

    initMenu();
    initBackToTop();
    initProductFilter();
    initRouteStatus();
    initContactForm();
    initImageFallback();
    initScrollReveal();
    initFooterYear();
})();
