(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  function randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // 新药品只需继续向此数组添加定义，无需修改购买流程。
  const productDefinitions = [
    {
      id: "healing-potion",
      name: "生命恢复药水",
      icon: "🧪",
      priceRange: [30, 45],
      effectRange: [12, 18],
      describe(value) {
        return `立即恢复 ${value} 点 HP`;
      },
      apply(state, value) {
        const healedAmount = Game.healPlayer(value, { target: Game.ui.pharmacyPanel });
        return `饮用生命恢复药水，恢复了 ${healedAmount} 点 HP。`;
      }
    },
    {
      id: "stamina-potion",
      name: "体力药水",
      icon: "⚡",
      priceRange: [35, 50],
      effectRange: [1, 1],
      describe() {
        return "下一回合额外获得 1 点能量";
      },
      apply(state, value) {
        state.nextTurnEnergyBonus += value;
        return "饮用体力药水：下一回合将额外获得 1 点能量。";
      }
    }
  ];

  function createOffer(definition) {
    return {
      definition,
      price: randomBetween(...definition.priceRange),
      effectValue: randomBetween(...definition.effectRange),
      sold: false
    };
  }

  function open() {
    const state = Game.state;
    const ui = Game.ui;

    state.battleState = "pharmacy";
    state.gameState = "pharmacy";
    state.pharmacyOffers = productDefinitions.map(createOffer);
    ui.mapPanel.hidden = true;
    ui.pharmacyPanel.hidden = false;
    ui.pharmacyMessage.textContent = "购买药水，或直接离开。";
    render();
    Game.updateDisplay();
  }

  function render() {
    const state = Game.state;
    const container = Game.ui.pharmacyOptions;
    container.innerHTML = "";

    state.pharmacyOffers.forEach((offer, index) => {
      const product = offer.definition;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pharmacy-product";
      button.innerHTML = `${product.icon} ${product.name}<span>${product.describe(offer.effectValue)}</span><span class="product-price">价格：${offer.price} 金币</span>`;
      button.disabled = offer.sold || state.gold < offer.price;
      button.addEventListener("click", () => buy(index));
      container.appendChild(button);
    });
  }

  function buy(index) {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    const offer = state.pharmacyOffers[index];

    if (state.battleState !== "pharmacy" || !offer || offer.sold || state.gold < offer.price) return;

    state.gold -= offer.price;
    offer.sold = true;
    Game.ui.pharmacyMessage.textContent = offer.definition.apply(state, offer.effectValue);
    render();
    Game.updateDisplay();
  }

  function leave() {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (state.battleState !== "pharmacy") return;

    Game.ui.pharmacyPanel.hidden = true;
    state.pharmacyOffers = [];

    if (state.nodeInProgress) state.nodeInProgress = false;

    Game.map.show("你离开了药坊，继续向前。");
  }

  Game.pharmacy = { productDefinitions, open, leave };
})();
