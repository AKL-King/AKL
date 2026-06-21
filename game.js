(function () {
  "use strict";

  const Game = window.Game = window.Game || {};
  const CHAPTER_SAVE_KEY = "fate-gate-chapter-progress-v1";

  Game.state = {
    gameState: "start",
    chapter: 1,
    maxPlayerHp: 50,
    playerHp: 50,
    gold: 100,
    completedBattles: 0,
    battleNumber: 1,
    mapLevel: 1,
    finalMapLevel: 12,
    nodeInProgress: false,
    mapStages: [],
    activeMapNodeId: null,
    mapOverlayOpen: false,
    bossDefeated: false,
    enemyMaxHp: 30,
    enemyHp: 30,
    playerShield: 0,
    maxEnergy: 3,
    energy: 3,
    turnEnergyLimit: 3,
    nextTurnEnergyBonus: 0,
    nextCardEffectMultiplier: 1,
    buffs: [],
    epicCards: [],
    carryShieldIntoNextBattle: false,
    turn: 1,
    totalTurns: 1,
    hand: [],
    deck: Game.deckSystem.createInitialDeck(),
    discardPile: [],
    battleState: "idle",
    currentNodeType: "battle",
    shopType: "normal",
    shopOffers: [],
    shopSellSelection: null,
    pharmacyOffers: [],
    arcaneMode: null,
    arcaneSelection: [],
    arcaneUsed: false,
    pendingBossReward: null
  };

  Game.ui = {
    startScreen: document.getElementById("start-screen"),
    startGame: document.getElementById("start-game"),
    chapterScreen: document.getElementById("chapter-screen"),
    chapterClearedTitle: document.getElementById("chapter-cleared-title"),
    chapterStartTitle: document.getElementById("chapter-start-title"),
    chapterStartMessage: document.getElementById("chapter-start-message"),
    continueChapter: document.getElementById("continue-chapter"),
    gameRoot: document.getElementById("game-root"),
    playerCharacter: document.getElementById("player-character"),
    enemyCharacter: document.getElementById("enemy-character"),
    shieldDisplay: document.getElementById("shield-display"),
    playerHp: document.getElementById("player-hp"),
    playerMaxHp: document.getElementById("player-max-hp"),
    gold: document.getElementById("gold"),
    persistentHud: document.getElementById("persistent-hud"),
    hudHp: document.getElementById("hud-hp"),
    hudMaxHp: document.getElementById("hud-max-hp"),
    hudShield: document.getElementById("hud-shield"),
    hudHand: document.getElementById("hud-hand"),
    hudDeck: document.getElementById("hud-deck"),
    hudGold: document.getElementById("hud-gold"),
    enemyHp: document.getElementById("enemy-hp"),
    enemyMaxHp: document.getElementById("enemy-max-hp"),
    shield: document.getElementById("player-shield"),
    energy: document.getElementById("energy"),
    energyMax: document.getElementById("energy-max"),
    turn: document.getElementById("turn-display"),
    message: document.getElementById("message"),
    handArea: document.getElementById("hand-area"),
    hand: document.getElementById("hand"),
    collectionCount: document.getElementById("collection-count"),
    deckCount: document.getElementById("deck-count"),
    discardCount: document.getElementById("discard-count"),
    endTurn: document.getElementById("end-turn"),
    rewardPanel: document.getElementById("reward-panel"),
    rewardOptions: document.getElementById("reward-options"),
    rewardMessage: document.getElementById("reward-message"),
    continueBattle: document.getElementById("continue-battle"),
    battleScreen: document.getElementById("battle-screen"),
    mapPanel: document.getElementById("map-panel"),
    mapBoard: document.getElementById("map-board"),
    mapFog: document.getElementById("map-fog"),
    mapConnections: document.getElementById("map-connections"),
    mapTitle: document.getElementById("map-title"),
    mapMessage: document.getElementById("map-message"),
    mapOptions: document.getElementById("map-options"),
    openMapOverlay: document.getElementById("open-map-overlay"),
    mapOverlay: document.getElementById("map-overlay"),
    closeMapOverlay: document.getElementById("close-map-overlay"),
    overlayMapFog: document.getElementById("overlay-map-fog"),
    overlayMapConnections: document.getElementById("overlay-map-connections"),
    overlayMapOptions: document.getElementById("overlay-map-options"),
    shopPanel: document.getElementById("shop-panel"),
    shopTitle: document.getElementById("shop-title"),
    shopMessage: document.getElementById("shop-message"),
    shopOptions: document.getElementById("shop-options"),
    sellOptions: document.getElementById("sell-options"),
    sellConfirmation: document.getElementById("sell-confirmation"),
    sellConfirmationText: document.getElementById("sell-confirmation-text"),
    confirmSell: document.getElementById("confirm-sell"),
    cancelSell: document.getElementById("cancel-sell"),
    leaveShop: document.getElementById("leave-shop"),
    pharmacyPanel: document.getElementById("pharmacy-panel"),
    pharmacyMessage: document.getElementById("pharmacy-message"),
    pharmacyOptions: document.getElementById("pharmacy-options"),
    leavePharmacy: document.getElementById("leave-pharmacy"),
    arcanePanel: document.getElementById("arcane-panel"),
    arcaneMessage: document.getElementById("arcane-message"),
    arcaneActions: document.getElementById("arcane-actions"),
    arcaneContent: document.getElementById("arcane-content"),
    arcaneUpgrade: document.getElementById("arcane-upgrade"),
    arcaneReforge: document.getElementById("arcane-reforge"),
    leaveArcane: document.getElementById("leave-arcane"),
    bossVictoryPanel: document.getElementById("boss-victory-panel"),
    bossRewardCard: document.getElementById("boss-reward-card"),
    claimBossReward: document.getElementById("claim-boss-reward"),
    bossRewardStatus: document.getElementById("boss-reward-status"),
    gameoverPanel: document.getElementById("gameover-panel"),
    gameoverTurn: document.getElementById("gameover-turn"),
    gameoverKills: document.getElementById("gameover-kills"),
    gameoverProgress: document.getElementById("gameover-progress"),
    restartGame: document.getElementById("restart-game")
  };

  Game.updateDisplay = function () {
    const state = Game.state;
    const ui = Game.ui;

    ui.playerHp.textContent = state.playerHp;
    ui.playerMaxHp.textContent = state.maxPlayerHp;
    ui.gold.textContent = state.gold;
    ui.enemyHp.textContent = state.enemyHp;
    ui.enemyMaxHp.textContent = state.enemyMaxHp;
    ui.shield.textContent = state.playerShield;
    ui.energy.textContent = state.energy;
    ui.energyMax.textContent = state.turnEnergyLimit;
    ui.hudHp.textContent = state.playerHp;
    ui.hudMaxHp.textContent = state.maxPlayerHp;
    ui.hudShield.textContent = state.playerShield;
    ui.hudHand.textContent = state.hand.length;
    ui.hudDeck.textContent = state.deck.length;
    ui.hudGold.textContent = state.gold;

    let battleLabel = "Battle";
    if (state.currentNodeType === "elite") battleLabel = "Elite";
    if (state.currentNodeType === "boss") battleLabel = "💀 BOSS战";
    ui.turn.textContent = `${battleLabel} ${state.battleNumber} · Turn ${state.turn}`;
    ui.collectionCount.textContent = state.deck.length + state.hand.length + state.discardPile.length;
    ui.deckCount.textContent = state.deck.length;
    ui.discardCount.textContent = state.discardPile.length;

    const canInspectMap = ["playing", "shop", "pharmacy", "arcane_table"].includes(state.battleState);
    ui.openMapOverlay.hidden = state.mapOverlayOpen || !canInspectMap;

    const battleOver = state.playerHp <= 0 || state.battleState !== "playing" || state.mapOverlayOpen;
    ui.endTurn.disabled = battleOver;

    if (battleOver) {
      ui.hand.querySelectorAll("button").forEach(button => {
        button.disabled = true;
      });
    }
  };

  Game.animateCardPlay = function (button) {
    const rect = button.getBoundingClientRect();
    const ghost = button.cloneNode(true);

    ghost.classList.add("card-play-ghost");
    Object.assign(ghost.style, {
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`
    });

    document.body.appendChild(ghost);
    window.setTimeout(() => ghost.remove(), 300);
  };

  Game.showCardAcquired = function (card, sourceElement = null) {
    const rarity = Game.rarities[card.rarity] ? card.rarity : "common";
    const overlay = document.createElement("div");
    const stage = document.createElement("div");
    const aura = document.createElement("div");
    const cardElement = document.createElement("div");

    overlay.className = "card-acquire-overlay";
    overlay.setAttribute("aria-hidden", "true");
    stage.className = `card-acquire-stage ${rarity}`;
    aura.className = "acquire-aura";
    cardElement.className = `card ${card.type} ${rarity} card-acquired`;
    cardElement.innerHTML = Game.cardMarkup(card);

    function elementCenter(element, fallbackX, fallbackY) {
      if (!element || typeof element.getBoundingClientRect !== "function") {
        return { x: fallbackX, y: fallbackY };
      }

      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: fallbackX, y: fallbackY };
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const source = elementCenter(sourceElement, viewportWidth / 2, viewportHeight * 0.42);
    const target = elementCenter(Game.ui.hand, viewportWidth / 2, viewportHeight - 105);

    stage.style.setProperty("--acquire-from-x", `${source.x}px`);
    stage.style.setProperty("--acquire-from-y", `${source.y}px`);
    stage.style.setProperty("--acquire-to-x", `${target.x}px`);
    stage.style.setProperty("--acquire-to-y", `${target.y}px`);

    stage.appendChild(aura);
    stage.appendChild(cardElement);
    overlay.appendChild(stage);
    document.body.appendChild(overlay);
    window.setTimeout(() => overlay.remove(), rarity === "common" ? 820 : 1100);
  };

  function replayUiAnimation(element, className) {
    element = Game.ensureVfxTarget(element);
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    window.setTimeout(() => element.classList.remove(className), 520);
  }

  Game.ensureVfxTarget = function (target) {
    if (target && typeof target.appendChild === "function") return target;

    const playerTarget = Game.ui?.playerCharacter || document.getElementById("player-character");
    if (playerTarget) return playerTarget;

    let fallback = document.getElementById("vfx-fallback-container");
    if (!fallback) {
      fallback = document.createElement("div");
      fallback.id = "vfx-fallback-container";
      fallback.className = "vfx-fallback-container";
      fallback.setAttribute("aria-hidden", "true");
      document.body.appendChild(fallback);
    }
    return fallback;
  };

  Game.showCombatNumber = function (target, value, type, allowZero = false) {
    if (value < 0 || (value === 0 && !allowZero)) return;

    target = Game.ensureVfxTarget(target);

    const number = document.createElement("span");
    const sign = type === "damage" ? "-" : "+";
    number.className = `combat-number ${type}`;
    number.textContent = `${sign}${value}`;
    target.appendChild(number);
    window.setTimeout(() => number.remove(), 780);
  };

  Game.triggerCardEffect = function (cardType, effectValue, options = {}) {
    const effectMap = {
      attack: [Game.ui.enemyCharacter, "enemy-hit"],
      heal: [Game.ui.playerCharacter, "player-heal"],
      block: [Game.ui.shieldDisplay, "shield-activated"]
    };
    const effect = effectMap[cardType];
    if (!effect) return;

    const [defaultElement, className] = effect;
    const element = Game.ensureVfxTarget(options.target || defaultElement);
    replayUiAnimation(element, className);

    if (cardType === "attack") {
      Game.showCombatNumber(Game.ui.enemyCharacter, effectValue, "damage");
    } else if (cardType === "heal") {
      Game.showCombatNumber(element, effectValue, "heal", true);
    } else if (cardType === "block") {
      Game.showCombatNumber(Game.ui.shieldDisplay, effectValue, "shield-gain");
    }
  };

  Game.healPlayer = function (amount, options = {}) {
    const state = Game.state;
    const healedAmount = Math.min(amount, state.maxPlayerHp - state.playerHp);
    state.playerHp += healedAmount;
    Game.triggerCardEffect("heal", healedAmount, options);
    return healedAmount;
  };

  Game.applyCardEffect = function (cardType, amount) {
    const state = Game.state;

    if (cardType === "attack") {
      const actualDamage = Math.min(amount, state.enemyHp);
      state.enemyHp = Math.max(0, state.enemyHp - amount);
      Game.triggerCardEffect("attack", actualDamage);
      return actualDamage;
    }

    if (cardType === "block") {
      state.playerShield += amount;
      Game.triggerCardEffect("block", amount);
      return amount;
    }

    if (cardType === "heal") return Game.healPlayer(amount);
    return 0;
  };

  Game.triggerPlayerDamage = function (damage) {
    if (damage <= 0) return;

    replayUiAnimation(Game.ui.playerCharacter, "player-hit");
    Game.showCombatNumber(Game.ui.playerCharacter, damage, "damage");
  };

  Game.renderHand = function () {
    const state = Game.state;
    const handElement = Game.ui.hand;
    handElement.innerHTML = "";

    if (state.hand.length === 0) {
      handElement.textContent = "本回合已没有手牌";
      return;
    }

    state.hand.forEach((card, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `card ${card.type} ${card.rarity}`;
      button.innerHTML = Game.cardMarkup(card);
      button.disabled = card.cost > state.energy;

      if (button.disabled) button.title = "能量不足";
      button.addEventListener("click", () => {
        Game.animateCardPlay(button);
        Game.battle.playCard(index);
      });
      handElement.appendChild(button);
    });
  };

  Game.openMapOverlay = function () {
    const state = Game.state;
    const ui = Game.ui;
    const allowedStates = ["playing", "shop", "pharmacy", "arcane_table"];
    if (state.mapOverlayOpen || !allowedStates.includes(state.battleState)) return;

    state.mapOverlayOpen = true;
    Game.map.renderOverlay();
    ui.mapOverlay.classList.remove("closing");
    ui.mapOverlay.hidden = false;
    document.body.classList.add("map-overlay-open");
    document.activeElement?.blur();
    ui.closeMapOverlay.focus();
    Game.updateDisplay();
  };

  Game.closeMapOverlay = function () {
    const state = Game.state;
    const ui = Game.ui;
    if (!state.mapOverlayOpen) return;

    state.mapOverlayOpen = false;
    ui.mapOverlay.classList.add("closing");
    document.body.classList.remove("map-overlay-open");

    if (state.battleState === "playing") Game.renderHand();
    Game.updateDisplay();

    window.setTimeout(() => {
      ui.mapOverlay.hidden = true;
      ui.mapOverlay.classList.remove("closing");
      if (!ui.openMapOverlay.hidden) ui.openMapOverlay.focus();
    }, 230);
  };

  Game.saveChapterProgress = function () {
    const state = Game.state;
    const saveData = {
      version: 1,
      chapter: state.chapter,
      hp: state.playerHp,
      maxHp: state.maxPlayerHp,
      gold: state.gold,
      shield: state.playerShield,
      energy: state.energy,
      maxEnergy: state.maxEnergy,
      turnEnergyLimit: state.turnEnergyLimit,
      nextTurnEnergyBonus: state.nextTurnEnergyBonus,
      nextCardEffectMultiplier: state.nextCardEffectMultiplier,
      buffs: [...state.buffs],
      deck: state.deck.map(card => ({ ...card })),
      epicCards: state.epicCards.map(card => ({ ...card })),
      completedBattles: state.completedBattles,
      battleNumber: state.battleNumber,
      totalTurns: state.totalTurns
    };

    try {
      localStorage.setItem(CHAPTER_SAVE_KEY, JSON.stringify(saveData));
      return true;
    } catch (error) {
      console.warn("章节存档写入失败：", error);
      return false;
    }
  };

  Game.showChapterStart = function () {
    const state = Game.state;
    const ui = Game.ui;
    ui.startScreen.hidden = true;
    ui.gameRoot.hidden = true;
    ui.chapterScreen.hidden = false;
    ui.chapterClearedTitle.textContent = `CHAPTER ${Math.max(1, state.chapter - 1)} CLEARED`;
    ui.chapterStartTitle.textContent = `Chapter ${state.chapter} Start`;
    ui.chapterStartMessage.textContent = `即将进入第 ${state.chapter} 章。你的生命、金币、护盾、卡组与增益均已继承。`;
  };

  Game.loadChapterProgress = function () {
    let saveData;
    try {
      saveData = JSON.parse(localStorage.getItem(CHAPTER_SAVE_KEY));
    } catch (error) {
      localStorage.removeItem(CHAPTER_SAVE_KEY);
      return false;
    }

    if (!saveData || saveData.version !== 1 || !Array.isArray(saveData.deck) || saveData.chapter < 2) return false;

    const savedMaxHp = Math.max(1, Number(saveData.maxHp) || 50);
    const loadedMaxHp = Math.max(50, savedMaxHp);
    const savedHp = Math.max(1, Number(saveData.hp) || 1);
    const loadedHp = savedMaxHp < 50
      ? Math.round((savedHp / savedMaxHp) * loadedMaxHp)
      : savedHp;

    Object.assign(Game.state, {
      gameState: "chapter",
      chapter: saveData.chapter,
      maxPlayerHp: loadedMaxHp,
      playerHp: Math.min(loadedMaxHp, loadedHp),
      gold: Math.max(0, saveData.gold || 0),
      playerShield: Math.max(0, saveData.shield || 0),
      energy: saveData.energy ?? 3,
      maxEnergy: saveData.maxEnergy ?? 3,
      turnEnergyLimit: saveData.turnEnergyLimit ?? 3,
      nextTurnEnergyBonus: saveData.nextTurnEnergyBonus ?? 0,
      nextCardEffectMultiplier: saveData.nextCardEffectMultiplier === 2 ? 2 : 1,
      buffs: Array.isArray(saveData.buffs) ? [...saveData.buffs] : [],
      epicCards: Array.isArray(saveData.epicCards) ? saveData.epicCards.map(card => ({ ...card })) : [],
      deck: saveData.deck.map(card => ({ ...card })),
      hand: [],
      discardPile: [],
      completedBattles: saveData.completedBattles || 0,
      battleNumber: saveData.battleNumber || 1,
      totalTurns: saveData.totalTurns || 1,
      mapLevel: 1,
      mapStages: [],
      activeMapNodeId: null,
      nodeInProgress: false,
      bossDefeated: false,
      battleState: "chapter",
      pendingBossReward: null,
      carryShieldIntoNextBattle: true
    });

    Game.showChapterStart();
    Game.renderHand();
    Game.updateDisplay();
    return true;
  };

  Game.continueChapter = function () {
    const state = Game.state;
    const ui = Game.ui;
    if (state.gameState !== "chapter") return;

    state.mapLevel = 2;
    state.mapStages = [];
    state.activeMapNodeId = null;
    state.nodeInProgress = false;
    state.bossDefeated = false;
    state.pendingBossReward = null;
    state.gameState = "map";
    state.battleState = "map";

    Game.map.generate();
    ui.chapterScreen.hidden = true;
    ui.gameRoot.hidden = false;
    ui.battleScreen.hidden = true;
    Game.map.show(`第 ${state.chapter} 章开始。新的地图在迷雾中展开。`);
  };

  function restartGame(clearChapterSave = true) {
    const state = Game.state;
    const ui = Game.ui;

    if (clearChapterSave) localStorage.removeItem(CHAPTER_SAVE_KEY);

    Object.assign(state, {
      gameState: "start",
      chapter: 1,
      maxPlayerHp: 50,
      playerHp: 50,
      gold: 100,
      completedBattles: 0,
      battleNumber: 1,
      mapLevel: 1,
      nodeInProgress: false,
      mapStages: [],
      activeMapNodeId: null,
      mapOverlayOpen: false,
      bossDefeated: false,
      enemyMaxHp: 30,
      enemyHp: 30,
      playerShield: 0,
      energy: state.maxEnergy,
      turnEnergyLimit: state.maxEnergy,
      nextTurnEnergyBonus: 0,
      nextCardEffectMultiplier: 1,
      buffs: [],
      epicCards: [],
      carryShieldIntoNextBattle: false,
      turn: 1,
      totalTurns: 1,
      hand: [],
      deck: Game.deckSystem.createInitialDeck(),
      discardPile: [],
      battleState: "idle",
      currentNodeType: "battle",
      shopType: "normal",
      shopOffers: [],
      shopSellSelection: null,
      pharmacyOffers: [],
      arcaneMode: null,
      arcaneSelection: [],
      arcaneUsed: false,
      pendingBossReward: null
    });

    ui.gameoverPanel.hidden = true;
    ui.chapterScreen.hidden = true;
    ui.mapOverlay.hidden = true;
    ui.mapOverlay.classList.remove("closing");
    document.body.classList.remove("map-overlay-open");
    ui.bossVictoryPanel.hidden = true;
    ui.rewardPanel.hidden = true;
    ui.mapPanel.hidden = true;
    ui.shopPanel.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.battleScreen.hidden = true;
    ui.gameRoot.hidden = true;
    ui.startScreen.hidden = false;
    ui.handArea.hidden = false;
    ui.endTurn.hidden = false;
    ui.rewardOptions.innerHTML = "";
    ui.mapOptions.innerHTML = "";
    ui.shopOptions.innerHTML = "";
    ui.sellOptions.innerHTML = "";
    ui.sellConfirmation.hidden = true;
    ui.pharmacyOptions.innerHTML = "";
    ui.arcaneContent.innerHTML = "";
    ui.bossRewardCard.innerHTML = "";
    ui.continueBattle.hidden = true;

    Game.map.generate();
    Game.deckSystem.shuffle(state.deck);
    Game.renderHand();
    Game.updateDisplay();
  }

  Game.restartGame = restartGame;

  Game.startGame = function () {
    const state = Game.state;
    const ui = Game.ui;
    if (state.gameState !== "start") return;

    state.gameState = "map";
    state.battleState = "map";
    state.mapLevel = 2;
    state.nodeInProgress = false;
    ui.startScreen.hidden = true;
    ui.gameRoot.hidden = false;
    ui.battleScreen.hidden = true;
    Game.map.show("迷雾散开，选择你的第一条路线。");
  };

  Game.ui.endTurn.addEventListener("click", Game.battle.endTurn);
  Game.ui.continueBattle.addEventListener("click", Game.battle.returnToMap);
  Game.ui.leaveShop.addEventListener("click", Game.shop.leave);
  Game.ui.confirmSell.addEventListener("click", Game.shop.confirmSell);
  Game.ui.cancelSell.addEventListener("click", Game.shop.cancelSell);
  Game.ui.leavePharmacy.addEventListener("click", Game.pharmacy.leave);
  Game.ui.arcaneUpgrade.addEventListener("click", Game.arcane.showUpgradeMode);
  Game.ui.arcaneReforge.addEventListener("click", Game.arcane.showReforgeMode);
  Game.ui.leaveArcane.addEventListener("click", Game.arcane.leave);
  Game.ui.restartGame.addEventListener("click", restartGame);
  Game.ui.claimBossReward.addEventListener("click", Game.battle.claimBossReward);
  Game.ui.startGame.addEventListener("click", Game.startGame);
  Game.ui.continueChapter.addEventListener("click", Game.continueChapter);
  Game.ui.openMapOverlay.addEventListener("click", Game.openMapOverlay);
  Game.ui.closeMapOverlay.addEventListener("click", Game.closeMapOverlay);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && Game.state.mapOverlayOpen) Game.closeMapOverlay();
  });

  if (!Game.loadChapterProgress()) restartGame(false);
})();
