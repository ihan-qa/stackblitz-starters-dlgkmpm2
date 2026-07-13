/* ==========================================
   Book Haven - main.js (FINAL, SAFE)
   Works with:
   - Subscribe alerts (footer)
   - Add to Cart (buttons with .add-to-cart + data-id/title/price)
   - View Cart (modal/backdrop + openModal(backdrop) if present)
   - Clear / Process Order (alert + storage update)
   - Contact & Custom forms (submit alerts + localStorage)
   ========================================== */

   (() => {
    "use strict";
  
    // ---------- Small helpers ----------
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  
    function safeAlert(msg) {
      // Some previews can block alerts; fallback to console
      try {
        alert(msg);
      } catch (e) {
        console.log("ALERT:", msg);
      }
    }
  
    // ---------- Storage (safe) ----------
    function getSafeStorage(kind) {
      try {
        const s = kind === "local" ? window.localStorage : window.sessionStorage;
        const k = "__storage_test__";
        s.setItem(k, "1");
        s.removeItem(k);
        return s;
      } catch (e) {
        return null;
      }
    }
  
    const ss = getSafeStorage("session");
    const ls = getSafeStorage("local");
  
    // Memory fallback (if storage blocked)
    const memory = {
      cart: [],
      inquiries: [],
      subscribers: []
    };
  
    // ---------- Subscribe ----------
    // Keep compatible with your existing HTML (onclick="subscribe()")
    window.subscribe = function subscribe() {
      // Try common ids; you can add your own here if needed
      const emailEl =
        $("#subscribeEmail") ||
        $("#newsletterEmail") ||
        $("#footerEmail") ||
        $("#subscribe-input") ||
        $("input[name='subscribeEmail']");
  
      const email = (emailEl?.value || "").trim();
      if (!email) return safeAlert("Please enter your email to subscribe.");
  
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!ok) return safeAlert("Please enter a valid email address.");
  
      // Save (best effort)
      try {
        const list = ls ? JSON.parse(ls.getItem("subscribers_v1") || "[]") : memory.subscribers;
        list.push({ email, createdAt: new Date().toISOString() });
        if (ls) ls.setItem("subscribers_v1", JSON.stringify(list));
        else memory.subscribers = list;
      } catch (e) {
        // ignore
      }
  
      safeAlert("Thank you for subscribing!");
      if (emailEl) emailEl.value = "";
    };
  
    // ---------- CART ----------
    const CART_KEY = "cartItems_v1";
  
    function getCart() {
      if (ss) {
        try {
          return JSON.parse(ss.getItem(CART_KEY) || "[]");
        } catch {
          return [];
        }
      }
      return memory.cart;
    }
  
    function setCart(cart) {
      if (ss) {
        try {
          ss.setItem(CART_KEY, JSON.stringify(cart));
          return;
        } catch (e) {}
      }
      memory.cart = cart;
    }
  
    function addToCartFromButton(btn) {
      // Supports your format:
      // data-id="bk1" data-title="Brie Mine 4Ever" data-price="16.99"
      const id =
        btn.dataset.id ||
        btn.getAttribute("data-id") ||
        (window.crypto?.randomUUID ? window.crypto.randomUUID() : String(Date.now()));
  
      const title =
        btn.dataset.title ||
        btn.getAttribute("data-title") ||
        btn.dataset.item ||
        btn.getAttribute("data-item") ||
        "Unknown Item";
  
      const priceRaw =
        btn.dataset.price ||
        btn.getAttribute("data-price") ||
        "0";
  
      const priceNum = Number(priceRaw);
      const price = Number.isFinite(priceNum) ? priceNum : 0;
  
      const cart = getCart();
      const existing = cart.find((x) => x.id === id);
  
      if (existing) existing.qty += 1;
      else cart.push({ id, title, price, qty: 1 });
  
      setCart(cart);
      safeAlert(`Added to cart: ${title}`);
    }
  
    // ---------- CART MODAL / BACKDROP (your openModal(backdrop) model) ----------
    function findCartBackdrop() {
      return (
        $("#cartBackdrop") ||
        $("#cartModalBackdrop") ||
        $(".cart-backdrop") ||
        $("[data-cart-backdrop]") ||
        $("#cartBackDrop") // sometimes typo
      );
    }
  
    function findCartItemsContainer(backdrop) {
      if (!backdrop) return null;
      return (
        $("#cartList", backdrop) ||
        $("#cartItems", backdrop) ||
        $(".cart-items", backdrop) ||
        $("[data-cart-items]", backdrop)
      );
    }
  
    function renderCart() {
      const backdrop = findCartBackdrop();
      const container = findCartItemsContainer(backdrop);
      if (!container) return;
  
      const cart = getCart();
      container.innerHTML = "";
  
      if (!cart.length) {
        container.textContent = "Your cart is empty.";
        return;
      }
  
      cart.forEach((item) => {
        const row = document.createElement("div");
        row.className = "cart-row";
        row.textContent = `${item.title} x${item.qty} ($${item.price.toFixed(2)})`;
        container.appendChild(row);
      });
    }
  
    function openCart() {
      const backdrop = findCartBackdrop();
      if (!backdrop) {
        return safeAlert(
          "Cart modal/backdrop not found. Add an element with id='cartBackdrop' (or class='cart-backdrop')."
        );
      }
  
      renderCart();
  
      // Use your function if exists
      if (typeof window.openModal === "function") {
        window.openModal(backdrop);
      } else {
        backdrop.style.display = "flex";
        backdrop.setAttribute("aria-hidden", "false");
      }
  
      // Focus close button if present
      const closeBtn =
        $("#cartCloseBtn", backdrop) ||
        $("[data-cart-close]", backdrop);
      closeBtn?.focus();
    }
  
    function closeCart() {
      const backdrop = findCartBackdrop();
      if (!backdrop) return;
  
      if (typeof window.closeModal === "function") {
        window.closeModal(backdrop);
      } else {
        backdrop.style.display = "none";
        backdrop.setAttribute("aria-hidden", "true");
      }
    }
  
    function clearCart() {
      setCart([]);
      safeAlert("Cart is cleared!");
      renderCart();
    }
  
    function processOrder() {
      const cart = getCart();
      if (!cart.length) return safeAlert("Your cart is empty.");
  
      safeAlert("Thank you for your order!");
      setCart([]);
      renderCart();
    }
  
    // ---------- FORMS (Contact + Custom) ----------
    const INQ_KEY = "inquiries_v1";
  
    function getInquiries() {
      if (ls) {
        try {
          return JSON.parse(ls.getItem(INQ_KEY) || "[]");
        } catch {
          return [];
        }
      }
      return memory.inquiries;
    }
  
    function setInquiries(items) {
      if (ls) {
        try {
          ls.setItem(INQ_KEY, JSON.stringify(items));
          return;
        } catch (e) {}
      }
      memory.inquiries = items;
    }
  
    function saveInquiry(obj) {
      const list = getInquiries();
      list.push(obj);
      setInquiries(list);
    }
  
    function readVal(form, selectors) {
      for (const sel of selectors) {
        const el = $(sel, form);
        if (el) return (el.value || "").trim();
      }
      return "";
    }
  
    function readChecked(form, selectors) {
      for (const sel of selectors) {
        const el = $(sel, form);
        if (el) return !!el.checked;
      }
      return false;
    }
  
    function bindContactForm() {
      const form =
        $("#contactForm") ||
        $("#contactUsForm") ||
        $("form[data-form='contact']");
  
      if (!form) return;
  
      form.addEventListener("submit", (e) => {
        e.preventDefault();
  
        const name = readVal(form, ["#name", "#fullName", "input[name='name']", "input[name='fullName']"]);
        const email = readVal(form, ["#email", "#emailAddress", "input[name='email']"]);
        const phone = readVal(form, ["#phone", "input[name='phone']"]);
        const message = readVal(form, ["#message", "#feedback", "textarea[name='message']", "textarea[name='feedback']"]);
        const customOrder = readChecked(form, ["#customOrder", "input[name='customOrder']"]);
  
        if (!name || !email || !message) {
          return safeAlert("Please fill in Name, Email, and Message.");
        }
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (!ok) return safeAlert("Please enter a valid email address.");
  
        saveInquiry({
          type: "contact",
          name,
          email,
          phone,
          message,
          customOrder,
          createdAt: new Date().toISOString()
        });
  
        safeAlert(`Thank you for your message, ${name}!`);
        form.reset();
      });
    }
  
    function bindCustomForm() {
      const form =
        $("#customOrderForm") ||
        $("#customForm") ||
        $("form[data-form='custom']");
  
      if (!form) return;
  
      form.addEventListener("submit", (e) => {
        e.preventDefault();
  
        const name = readVal(form, ["#c_name", "#name", "input[name='name']", "input[name='c_name']"]);
        const email = readVal(form, ["#c_email", "#email", "input[name='email']", "input[name='c_email']"]);
        const title = readVal(form, ["#c_title", "#bookTitle", "input[name='title']", "input[name='bookTitle']", "input[name='c_title']"]);
        const details = readVal(form, ["#c_details", "#details", "textarea[name='details']", "textarea[name='c_details']"]);
  
        if (!name || !email || !title) {
          return safeAlert("Please fill in Name, Email, and Book Title.");
        }
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (!ok) return safeAlert("Please enter a valid email address.");
  
        saveInquiry({
          type: "custom",
          name,
          email,
          title,
          details,
          createdAt: new Date().toISOString()
        });
  
        safeAlert(`Custom order received! Thanks, ${name}.`);
        form.reset();
      });
    }
  
    // ---------- INIT (never crash) ----------
    document.addEventListener("DOMContentLoaded", () => {
      // Event delegation for buttons (works even if cards load later)
      document.addEventListener("click", (e) => {
        const addBtn = e.target.closest(".add-to-cart");
        if (addBtn) addToCartFromButton(addBtn);
  
        if (e.target.closest("#viewCartBtn") || e.target.closest("[data-view-cart]")) openCart();
        if (e.target.closest("#cartCloseBtn") || e.target.closest("[data-cart-close]")) closeCart();
        if (e.target.closest("#clearCartBtn") || e.target.closest("[data-cart-clear]")) clearCart();
        if (e.target.closest("#processOrderBtn") || e.target.closest("[data-cart-process]")) processOrder();
      });
  
      // Close cart with ESC
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeCart();
      });
  
      // Bind forms
      bindContactForm();
      bindCustomForm();
  
      // Initial cart render if modal exists
      renderCart();
    });
  })();
  