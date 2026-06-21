(function () {
  "use strict";

  const Game = window.Game = window.Game || {};
  const SELL_PRICES = { common: 10, rare: 50, epic: 100 };

  function open(shopType = "normal") {
    const state = Game.state;
    const ui = Game.ui;
    const isAdvanced = shopType === "advanced";

    state.battleState = "shop";
    state.gameState = "shop";
    state.shopType = shopType;
    state.shopSellSelection = null;
    ui.mapPanel.hidden = true;
    ui.shopPanel.hidden = false;
    ui.shopTitle.textContent = isAdvanced ? "高级商店" : "云游商人";
    ui.shopMessage.textContent = isAdvanced
      ? "这里出售更多稀有强化卡，也可以出售卡牌换取金币。"
      : "低价基础卡牌适合补强，也可以出售卡牌换取金币。";

    state.shopOffers = Array.from({ length: 3 }, () => ({
      card: Game.createRandomCard(isAdvanced ? 0.7 : 0),
      price: isAdvanced
        ? Math.floor(Math.random() * 36) + 45
        : Math.floor(Math.random() * 16) + 20,
      sold: false
    }));

    render();
    Game.updateDisplay();
  }

  function render() {
    const state = Game.state;
    const ui = Game.ui;
    ui.shopOptions.innerHTML = "";

    state.shopOffers.forEach((offer, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `card ${offer.card.type} ${offer.card.rarity}`;
      button.innerHTML = Game.cardMarkup(offer.card, { price: offer.price });
      button.disabled = offer.sold || state.gold < offer.price;
      button.addEventListener("click", () => buyCard(index, button));
      ui.shopOptions.appendChild(button);
    });

    renderSellOptions();
  }

  function buyCard(index, sourceElement) {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    const offer = state.shopOffers[index];
    if (state.battleState !== "shop" || !offer || offer.sold || state.gold < offer.price) return;

    state.gold -= offer.price;
    state.deck.push({ ...offer.card });
    Game.showCardAcquired(offer.card, sourceElement);
    offer.sold = true;
    Game.ui.shopMessage.textContent = `购买成功：${offer.card.name}已加入卡组。`;
    render();
    Game.updateDisplay();
  }

  function renderSellOptions() {
    const state = Game.state;
    const ui = Game.ui;
    const container = ui.sellOptions;
    container.innerHTML = "";

    if (state.deck.length <= 1) {
      container.textContent = "至少需要保留一张卡牌，当前无法继续出售。";
      state.shopSellSelection = null;
      renderSellConfirmation();
      return;
    }

    state.deck.forEach((card, index) => {
      const sellPrice = SELL_PRICES[card.rarity] ?? SELL_PRICES.common;
      const rarityLabel = Game.rarities[card.rarity]?.label || "普通";
      const button = document.createElement("button");
      button.type = "button";
      button.className = `sell-card ${card.rarity}${state.shopSellSelection === index ? " selected" : ""}`;
      button.innerHTML = `<strong>${card.name}</strong><span>${card.type} · ${rarityLabel}</span><small>出售：${sellPrice} 金币</small>`;
      button.addEventListener("click", () => selectSellCard(index));
      container.appendChild(button);
    });

    renderSellConfirmation();
  }

  function selectSellCard(index) {
    const state = Game.state;
    if (state.mapOverlayOpen || state.battleState !== "shop" || !state.deck[index]) return;

    state.shopSellSelection = index;
    renderSellOptions();
  }

  function renderSellConfirmation() {
    const state = Game.state;
    const ui = Game.ui;
    const card = state.shopSellSelection === null ? null : state.deck[state.shopSellSelection];

    ui.sellConfirmation.hidden = !card;
    if (!card) return;

    const sellPrice = SELL_PRICES[card.rarity] ?? SELL_PRICES.common;
    ui.sellConfirmationText.textContent = `确认出售 ${card.name}？你将获得 ${sellPrice} 金币。`;
  }

  function confirmSell() {
    const state = Game.state;
    const index = state.shopSellSelection;
    const card = index === null ? null : state.deck[index];
    if (state.mapOverlayOpen || state.battleState !== "shop" || !card || state.deck.length <= 1) return;

    const sellPrice = SELL_PRICES[card.rarity] ?? SELL_PRICES.common;
    const [soldCard] = state.deck.splice(index, 1);
    state.gold += sellPrice;
    state.shopSellSelection = null;
    Game.ui.shopMessage.textContent = `已出售${soldCard.name}，获得 ${sellPrice} 金币。`;
    render();
    Game.updateDisplay();
  }

  function cancelSell() {
    const state = Game.state;
    if (state.mapOverlayOpen || state.battleState !== "shop") return;

    state.shopSellSelection = null;
    renderSellOptions();
  }

  function leave() {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (state.battleState !== "shop") return;

    Game.ui.shopPanel.hidden = true;
    state.shopOffers = [];
    state.shopSellSelection = null;
    Game.ui.sellConfirmation.hidden = true;

    if (state.nodeInProgress) state.nodeInProgress = false;

    const shopName = state.shopType === "advanced" ? "高级商店" : "云游商人";
    Game.map.show(`你离开了${shopName}，继续向前。`);
  }

  Game.shop = { SELL_PRICES, open, confirmSell, cancelSell, leave };
})();
