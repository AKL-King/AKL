(function () {
  "use strict";

  const Game = window.Game = window.Game || {};
  const SELL_PRICES = { common: 10, rare: 50, epic: 100 };

  function canOpen(options = {}) {
    const state = Game.state;
    if (options.forced) return Boolean(state) && !state.mapOverlayOpen;
    if (!state || state.mapOverlayOpen || state.shopOpen) return false;
    if (state.battleState === "playing" || state.gameState === "boss" || state.gameState === "gameover") return false;
    return ["map", "reward", "rewardSelected", "arcane_table"].includes(state.battleState);
  }

  function currentShopType() {
    const state = Game.state;
    return state.chapter > 1 || state.mapLevel >= 7 ? "advanced" : "normal";
  }

  function open(shopType = currentShopType(), options = {}) {
    const state = Game.state;
    const ui = Game.ui;
    const forced = Boolean(options.forced || state.forcedDeckManagement);
    const isAdvanced = shopType === "advanced";
    if (!canOpen({ forced })) return;

    state.shopOpen = true;
    state.forcedDeckManagement = forced;
    state.shopType = shopType;
    state.shopSellSelection = null;
    ui.shopPanel.hidden = false;
    ui.leaveShop.disabled = forced;
    ui.deckOverloadPanel.hidden = !forced;
    if (forced) ui.deckOverloadCount.textContent = Game.totalDeckSize();
    ui.shopTitle.textContent = forced ? "卡组管理" : isAdvanced ? "高级商店" : "云游商人";
    ui.shopMessage.textContent = forced
      ? `Deck Overloaded：当前 ${Game.totalDeckSize()} / ${Game.maxDeckSize}。请出售卡牌至50张或以下。`
      : isAdvanced
      ? "这里出售更多稀有强化卡，也可以出售卡牌换取金币。"
      : "低价基础卡牌适合补强，也可以出售卡牌换取金币。";

    state.shopOffers = forced ? [] : Array.from({ length: 3 }, () => ({
      card: Game.createRandomCard(isAdvanced ? 0.7 : 0),
      price: isAdvanced
        ? Math.floor(Math.random() * 36) + 45
        : Math.floor(Math.random() * 16) + 20,
      sold: false
    }));

    Game.ui.shopMessage.textContent = `史诗技能购买成功：${card.name} 已加入史诗技能池，不进入普通卡组。本轮回史诗栏已售罄。`;
    render();
    Game.ui.shopMessage.textContent = `史诗技能购买成功：${card.name} 已加入史诗技能池，不进入普通卡组。本轮回史诗栏已售罄。`;
    Game.updateDisplay();
  }

  function render() {
    const state = Game.state;
    const ui = Game.ui;
    ui.shopOptions.innerHTML = "";
    if (ui.epicShopSlot) ui.epicShopSlot.innerHTML = "";

    if (state.forcedDeckManagement) {
      ui.shopOptions.textContent = "卡组过载期间无法购买卡牌，请先出售多余卡牌。";
      if (ui.epicShopSlot) ui.epicShopSlot.textContent = "卡组过载期间无法购买史诗卡。";
    }

    state.shopOffers.forEach((offer, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = Game.cardClass(offer.card);
      button.innerHTML = Game.cardMarkup(offer.card, { price: offer.price });
      button.disabled = offer.sold || state.gold < offer.price;
      button.addEventListener("click", () => buyCard(index, button));
      ui.shopOptions.appendChild(button);
    });

    renderEpicOffer();
    renderSellOptions();
  }

  function epicPrice() {
    return 300 + ((Game.state.runIndex || Game.state.chapter || 1) * 50);
  }

  function shouldGuaranteeEpicBeforeFirstBoss() {
    const state = Game.state;
    return state.chapter === 1 && !state.bossDefeated && !state.epicPurchasedThisRun;
  }

  function renderEpicOffer() {
    const state = Game.state;
    const ui = Game.ui;
    if (state.forcedDeckManagement || !ui.epicShopSlot) return;

    const price = epicPrice();
    const card = Game.createEpicReward();
    const wrapper = document.createElement("div");
    wrapper.className = "epic-shop-offer";
    const guaranteedBeforeBoss = shouldGuaranteeEpicBeforeFirstBoss();

    if (state.epicPurchasedThisRun) {
      const displayCard = card || Game.createEpicSkill("echo");
      wrapper.innerHTML = `
        <div class="${Game.cardClass(displayCard)} shop-epic-card">${Game.cardMarkup(displayCard, { price })}</div>
        <div class="epic-sold-out">SOLD OUT</div>
        <p>Run ${state.runIndex || state.chapter || 1} 已购买史诗卡，下一轮回自动补货。</p>
      `;
      ui.epicShopSlot.appendChild(wrapper);
      return;
    }

    if (!card) {
      wrapper.innerHTML = `
        <div class="epic-sold-out">ALL OWNED</div>
        <p>所有史诗技能都已被登记为 owned，本局不会重复刷新。</p>
      `;
      ui.epicShopSlot.appendChild(wrapper);
      return;
    }

    if (false && (state.epicCards?.length || 0) >= Game.epicSlotLimit) {
      wrapper.innerHTML = `
        <div class="${Game.cardClass(card)} shop-epic-card">${Game.cardMarkup(card, { price })}</div>
        <div class="epic-sold-out">SLOTS FULL</div>
        <p>Slot 4 / Slot 5 已满，史诗卡不会进入普通卡组。</p>
      `;
      ui.epicShopSlot.appendChild(wrapper);
      return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = `${Game.cardClass(card)} shop-epic-card`;
    button.innerHTML = Game.cardMarkup(card, { price });
    button.disabled = state.gold < price;
    button.addEventListener("click", () => buyEpicCard(card, price, button));
    wrapper.appendChild(button);

    const meta = document.createElement("p");
    meta.textContent = guaranteedBeforeBoss
      ? `首次Boss前保底出现 · Run ${state.runIndex || state.chapter || 1} · 价格 ${price} 金币 · 每轮回限购1张`
      : `Run ${state.runIndex || state.chapter || 1} · 价格 ${price} 金币 · 每轮回限购1张`;
    wrapper.appendChild(meta);
    ui.epicShopSlot.appendChild(wrapper);
  }

  function buyEpicCard(card, price, sourceElement) {
    const state = Game.state;
    if (!state.shopOpen || state.forcedDeckManagement || state.epicPurchasedThisRun || state.gold < price) return;
    if (!card || Game.isEpicOwned(card.id || (card.type === "amplify" ? "echo" : card.type))) return;
    if (false && (state.epicCards?.length || 0) >= Game.epicSlotLimit) return;

    state.gold -= price;
    const added = Game.addEpicCard(card);
    if (!added) return;
    state.epicPurchasedThisRun = true;
    Game.showCardAcquired(card, sourceElement);
    Game.ui.shopMessage.textContent = `史诗技能购买成功：${card.name} 已加入史诗技能池，不进入普通卡组。本轮回史诗栏已售罄。`;
    Game.ui.shopMessage.textContent = `史诗卡购买成功：${card.name} 已进入 Slot 4 / Slot 5，不进入普通卡组。本轮回史诗栏已售罄。`;
    render();
    Game.ui.shopMessage.textContent = `史诗技能购买成功：${card.name} 已加入史诗技能池，不进入普通卡组。本轮回史诗栏已售罄。`;
    Game.updateDisplay();
  }

  function buyCard(index, sourceElement) {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    const offer = state.shopOffers[index];
    if (!state.shopOpen || !offer || offer.sold || state.gold < offer.price) return;

    state.gold -= offer.price;
    state.deck.push({ ...offer.card });
    Game.showCardAcquired(offer.card, sourceElement);
    offer.sold = true;
    Game.ui.shopMessage.textContent = Game.isDeckOverloaded()
      ? `购买成功：${offer.card.name}已加入卡组。当前 ${Game.totalDeckSize()} / ${Game.maxDeckSize}，卡组已过载，下次战斗前必须整理。`
      : `购买成功：${offer.card.name}已加入卡组。`;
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
    if (state.mapOverlayOpen || !state.shopOpen || !state.deck[index]) return;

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
    if (state.mapOverlayOpen || !state.shopOpen || !card || state.deck.length <= 1) return;

    const sellPrice = SELL_PRICES[card.rarity] ?? SELL_PRICES.common;
    const [soldCard] = state.deck.splice(index, 1);
    state.gold += sellPrice;
    if (soldCard?.id === "energy_surge" || soldCard?.type === "energy_surge") {
      Game.markEnergySurgeObtained();
    }
    state.shopSellSelection = null;
    if (state.forcedDeckManagement && Game.ui.deckOverloadCount) {
      Game.ui.deckOverloadCount.textContent = Game.totalDeckSize();
    }
    Game.ui.shopMessage.textContent = state.forcedDeckManagement
      ? `已出售${soldCard.name}，获得 ${sellPrice} 金币。当前 ${Game.totalDeckSize()} / ${Game.maxDeckSize}。`
      : `已出售${soldCard.name}，获得 ${sellPrice} 金币。`;
    render();
    Game.updateDisplay();
    Game.tryContinuePendingBattle();
  }

  function cancelSell() {
    const state = Game.state;
    if (state.mapOverlayOpen || !state.shopOpen) return;

    state.shopSellSelection = null;
    renderSellOptions();
  }

  function leave(options = {}) {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (!state.shopOpen) return;
    if (state.forcedDeckManagement && !options.force && Game.isDeckOverloaded()) {
      Game.ui.shopMessage.textContent = `卡组仍然过载：当前 ${Game.totalDeckSize()} / ${Game.maxDeckSize}。必须整理后才能离开。`;
      return;
    }

    Game.ui.shopPanel.hidden = true;
    state.shopOpen = false;
    if (!Game.isDeckOverloaded()) {
      state.forcedDeckManagement = false;
      state.pendingBattleType = null;
    }
    state.shopOffers = [];
    state.shopSellSelection = null;
    Game.ui.sellConfirmation.hidden = true;
    Game.ui.leaveShop.disabled = false;
    Game.ui.deckOverloadPanel.hidden = true;
    Game.updateDisplay();
  }

  Game.shop = { SELL_PRICES, canOpen, open, confirmSell, cancelSell, leave };
})();
