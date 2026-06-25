(function () {
  "use strict";

  const Game = window.Game = window.Game || {};
  const UPGRADE_COST = 40;
  const UPGRADE_AMOUNT = 3;

  function open() {
    const state = Game.state;
    const ui = Game.ui;

    state.gameState = "arcane_table";
    state.battleState = "arcane_table";
    state.arcaneMode = null;
    state.arcaneSelection = [];
    state.arcaneUsed = false;
    ui.mapPanel.hidden = true;
    ui.arcanePanel.hidden = false;
    ui.arcaneActions.hidden = false;
    ui.arcaneContent.innerHTML = "";
    ui.arcaneMessage.textContent = "符文正在低语。选择一种卡牌进化方式。";
    Game.updateDisplay();
  }

  function showUpgradeMode() {
    const state = Game.state;
    if (state.mapOverlayOpen || state.battleState !== "arcane_table" || state.arcaneUsed) return;

    state.arcaneMode = "upgrade";
    state.arcaneSelection = [];
    Game.ui.arcaneMessage.textContent = `选择一张卡牌，花费 ${UPGRADE_COST} 金币使其效果 +${UPGRADE_AMOUNT}。`;
    renderUpgradeOptions();
  }

  function renderUpgradeOptions() {
    const state = Game.state;
    const container = Game.ui.arcaneContent;
    container.innerHTML = '<h3>选择要升华的卡牌</h3><div class="arcane-card-list"></div>';
    const list = container.querySelector(".arcane-card-list");

    state.deck.forEach((card, index) => {
      if (card.isUpgradable === false) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = `arcane-card-option ${card.rarity}`;
      button.innerHTML = `<strong>${card.name}</strong><span>${card.description}</span><small>${Game.rarities[card.rarity]?.label || "普通"}</small>`;
      button.disabled = state.gold < UPGRADE_COST;
      button.addEventListener("click", () => upgradeCard(index));
      list.appendChild(button);
    });
  }

  function upgradeCard(index) {
    const state = Game.state;
    const card = state.deck[index];
    if (state.mapOverlayOpen || state.arcaneUsed || !card || state.gold < UPGRADE_COST) return;
    if (card.isUpgradable === false) return;

    state.gold -= UPGRADE_COST;
    card.baseName = card.baseName || card.name;
    card.upgradeLevel = (card.upgradeLevel || 0) + 1;
    card.value += UPGRADE_AMOUNT;
    card.name = card.upgradeLevel === 1 ? `${card.baseName}+` : `${card.baseName}+${card.upgradeLevel}`;
    Game.updateCardDescription(card);
    state.arcaneUsed = true;

    showResult(card, `${card.baseName}已升华：效果提升 ${UPGRADE_AMOUNT} 点。`);
    Game.updateDisplay();
  }

  function showReforgeMode() {
    const state = Game.state;
    if (state.mapOverlayOpen || state.battleState !== "arcane_table" || state.arcaneUsed) return;

    state.arcaneMode = "reforge";
    state.arcaneSelection = [];
    Game.ui.arcaneMessage.textContent = "选择 3 张同类型的普通卡牌进行重构。";
    renderReforgeOptions();
  }

  function renderReforgeOptions() {
    const state = Game.state;
    const container = Game.ui.arcaneContent;
    const selectedType = state.arcaneSelection.length > 0
      ? state.deck[state.arcaneSelection[0]]?.type
      : null;

    container.innerHTML = '<h3>选择三张普通卡</h3><div class="arcane-card-list"></div><button class="arcane-confirm" type="button">确认重构</button>';
    const list = container.querySelector(".arcane-card-list");
    const confirmButton = container.querySelector(".arcane-confirm");

    state.deck.forEach((card, index) => {
      if (card.rarity !== "common") return;

      const selected = state.arcaneSelection.includes(index);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `arcane-card-option common${selected ? " selected" : ""}`;
      button.innerHTML = `<strong>${card.name}</strong><span>${card.description}</span><small>${card.type}</small>`;
      button.disabled = !selected && (
        (selectedType && card.type !== selectedType) || state.arcaneSelection.length >= 3
      );
      button.addEventListener("click", () => toggleReforgeCard(index));
      list.appendChild(button);
    });

    confirmButton.disabled = state.arcaneSelection.length !== 3;
    confirmButton.textContent = `确认重构（${state.arcaneSelection.length}/3）`;
    confirmButton.addEventListener("click", () => confirmReforge(confirmButton));
  }

  function toggleReforgeCard(index) {
    const state = Game.state;
    if (state.mapOverlayOpen || state.arcaneUsed) return;

    const selectedIndex = state.arcaneSelection.indexOf(index);
    if (selectedIndex >= 0) {
      state.arcaneSelection.splice(selectedIndex, 1);
    } else {
      const card = state.deck[index];
      const selectedType = state.arcaneSelection.length > 0
        ? state.deck[state.arcaneSelection[0]]?.type
        : card?.type;
      if (!card || card.rarity !== "common" || card.type !== selectedType || state.arcaneSelection.length >= 3) return;
      state.arcaneSelection.push(index);
    }

    renderReforgeOptions();
  }

  function confirmReforge(sourceElement) {
    const state = Game.state;
    if (state.mapOverlayOpen || state.arcaneUsed || state.arcaneSelection.length !== 3) return;

    const selectedCards = state.arcaneSelection.map(index => state.deck[index]);
    const type = selectedCards[0]?.type;
    if (!type || selectedCards.some(card => !card || card.rarity !== "common" || card.type !== type)) return;

    [...state.arcaneSelection].sort((a, b) => b - a).forEach(index => state.deck.splice(index, 1));
    const rareCard = Game.createCard(type, "rare");
    state.deck.push(rareCard);
    state.arcaneSelection = [];
    state.arcaneUsed = true;

    Game.showCardAcquired(rareCard, sourceElement);
    showResult(rareCard, `三张普通${type}卡已重构为稀有卡！`);
    Game.updateDisplay();
  }

  function showResult(card, message) {
    const ui = Game.ui;
    ui.arcaneActions.hidden = true;
    ui.arcaneMessage.textContent = message;
    ui.arcaneContent.innerHTML = `<div class="arcane-result"><div class="${Game.cardClass(card)}">${Game.cardMarkup(card)}</div></div>`;
  }

  function leave() {
    const state = Game.state;
    if (state.mapOverlayOpen || state.battleState !== "arcane_table") return;

    Game.ui.arcanePanel.hidden = true;
    state.arcaneSelection = [];

    if (state.nodeInProgress) state.nodeInProgress = false;

    Game.map.show("你离开秘术台，符文光芒在身后逐渐熄灭。");
  }

  Game.arcane = { open, showUpgradeMode, showReforgeMode, leave };
})();
