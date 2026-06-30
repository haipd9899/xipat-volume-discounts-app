/**
 * Volume Discounts Widget
 * Renders tier table and highlights active tier based on quantity selector.
 */
(function () {
  "use strict";

  const TRANSLATIONS = {
    en: { quantity: "Quantity", discount: "Discount", price: "Price per item", upsell: "Add {quantity} more to save {discount}!" },
    vi: { quantity: "Số lượng", discount: "Giảm giá", price: "Giá mỗi sản phẩm", upsell: "Thêm {quantity} sản phẩm nữa để tiết kiệm {discount}!" },
    fr: { quantity: "Quantité", discount: "Remise", price: "Prix unitaire", upsell: "Ajoutez {quantity} de plus pour économiser {discount} !" },
    de: { quantity: "Menge", discount: "Rabatt", price: "Preis pro Stück", upsell: "Fügen Sie {quantity} mehr hinzu und sparen Sie {discount}!" },
    es: { quantity: "Cantidad", discount: "Descuento", price: "Precio por unidad", upsell: "¡Añade {quantity} más para ahorrar {discount}!" },
    ja: { quantity: "数量", discount: "割引", price: "単価", upsell: "あと{quantity}個追加で{discount}お得！" },
    zh: { quantity: "数量", discount: "折扣", price: "单价", upsell: "再加{quantity}件即可节省{discount}！" },
  };

  /** @type {Object<string, {tiers: any[], blockId: string, productPrice: number, upsellTemplate: string}>} */
  const instances = {};

  window.VolumeDiscountsWidget = {
    /**
     * @param {Object} options
     * @param {string} options.blockId
     * @param {string} options.productId
     * @param {number} options.productPrice
     * @param {string} options.upsellTemplate
     * @param {string} options.locale
     */
    init: function (options) {
      const { blockId, productId, productPrice, upsellTemplate, locale } = options;

      // Fetch tiers from app proxy
      fetch(`/apps/volume-discounts/api/tiers?productId=${encodeURIComponent(productId)}`)
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!data.tiers || data.tiers.length === 0) {
            // Hide widget if no tiers
            const container = document.getElementById("vd-tier-table-" + blockId);
            if (container) container.style.display = "none";
            return;
          }

          instances[blockId] = {
            tiers: data.tiers,
            blockId: blockId,
            productPrice: productPrice,
            upsellTemplate: upsellTemplate,
          };

          renderTiers(blockId, data.tiers, productPrice, locale);
          observeQuantitySelector(blockId);
        })
        .catch(function () {
          // Silently fail - don't break the page
          var container = document.getElementById("vd-tier-table-" + blockId);
          if (container) container.style.display = "none";
        });
    },
  };

  function renderTiers(blockId, tiers, productPrice, locale) {
    const tbody = document.getElementById("vd-tier-rows-" + blockId);
    if (!tbody) return;

    tbody.innerHTML = "";

    tiers.forEach(function (tier) {
      const row = document.createElement("tr");
      row.dataset.min = tier.minQuantity;
      row.dataset.max = tier.maxQuantity || "";

      const qtyText =
        tier.maxQuantity
          ? tier.minQuantity + " - " + tier.maxQuantity
          : tier.minQuantity + "+";

      const discountText =
        tier.discountType === "PERCENTAGE"
          ? tier.discountValue + "%"
          : "$" + tier.discountValue.toFixed(2);

      let priceAfterDiscount;
      if (tier.discountType === "PERCENTAGE") {
        priceAfterDiscount = productPrice * (1 - tier.discountValue / 100);
      } else {
        priceAfterDiscount = Math.max(0, productPrice - tier.discountValue);
      }

      row.innerHTML =
        "<td>" + qtyText + "</td>" +
        "<td>" + discountText + "</td>" +
        "<td>$" + priceAfterDiscount.toFixed(2) + "</td>";

      tbody.appendChild(row);
    });
  }

  function updateHighlight(blockId, quantity) {
    const instance = instances[blockId];
    if (!instance) return;

    const tbody = document.getElementById("vd-tier-rows-" + blockId);
    const upsell = document.getElementById("vd-upsell-" + blockId);
    if (!tbody) return;

    const rows = tbody.querySelectorAll("tr");
    let activeTier = null;
    let nextTier = null;

    rows.forEach(function (row) {
      row.classList.remove("vd-active");
      const min = parseInt(row.dataset.min);
      const max = row.dataset.max ? parseInt(row.dataset.max) : Infinity;

      if (quantity >= min && quantity <= max) {
        row.classList.add("vd-active");
        activeTier = { min: min, max: max };
      }

      // Find next tier above current quantity
      if (quantity < min && !nextTier) {
        const tierData = instance.tiers.find(function (t) { return t.minQuantity === min; });
        nextTier = tierData;
      }
    });

    // Show upsell nudge
    if (upsell && nextTier && !activeTier) {
      const needed = nextTier.minQuantity - quantity;
      const discountText =
        nextTier.discountType === "PERCENTAGE"
          ? nextTier.discountValue + "%"
          : "$" + nextTier.discountValue.toFixed(2);

      upsell.textContent = instance.upsellTemplate
        .replace("{quantity}", needed)
        .replace("{discount}", discountText);
      upsell.style.display = "block";
    } else if (upsell && activeTier) {
      // Check if there's a higher tier
      const currentMax = activeTier.max;
      if (currentMax !== Infinity) {
        const higherTier = instance.tiers.find(function (t) { return t.minQuantity > currentMax; });
        if (higherTier) {
          const needed = higherTier.minQuantity - quantity;
          const discountText =
            higherTier.discountType === "PERCENTAGE"
              ? higherTier.discountValue + "%"
              : "$" + higherTier.discountValue.toFixed(2);
          upsell.textContent = instance.upsellTemplate
            .replace("{quantity}", needed)
            .replace("{discount}", discountText);
          upsell.style.display = "block";
        } else {
          upsell.style.display = "none";
        }
      } else {
        upsell.style.display = "none";
      }
    } else if (upsell) {
      upsell.style.display = "none";
    }
  }

  function observeQuantitySelector(blockId) {
    // Find quantity input on the product page
    const selectors = [
      'input[name="quantity"]',
      ".quantity-selector input",
      ".product-form__quantity input",
      '[data-quantity-input] input',
      ".quantity input[type='number']",
    ];

    let quantityInput = null;
    for (var i = 0; i < selectors.length; i++) {
      quantityInput = document.querySelector(selectors[i]);
      if (quantityInput) break;
    }

    if (!quantityInput) return;

    // Initial highlight
    updateHighlight(blockId, parseInt(quantityInput.value) || 1);

    // Listen for changes
    quantityInput.addEventListener("input", function () {
      updateHighlight(blockId, parseInt(quantityInput.value) || 1);
    });
    quantityInput.addEventListener("change", function () {
      updateHighlight(blockId, parseInt(quantityInput.value) || 1);
    });

    // Also observe mutations (some themes use buttons to change quantity)
    const observer = new MutationObserver(function () {
      updateHighlight(blockId, parseInt(quantityInput.value) || 1);
    });

    observer.observe(quantityInput, { attributes: true, attributeFilter: ["value"] });
  }
})();
