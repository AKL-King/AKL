(function () {
  "use strict";

  const Game = window.Game = window.Game || {};
  const CHAPTER_SAVE_KEY = "fate-gate-chapter-progress-v1";
  const MAX_DECK_SIZE = 50;
  const INITIAL_GOLD = 200;
  const EPIC_SLOT_LIMIT = 3;

  function createEpicRegistry(ownedIds = []) {
    const ownedSet = new Set(ownedIds);
    return Object.keys(Game.epicSkillDefinitions || {}).reduce((registry, id) => {
      registry[id] = { owned: ownedSet.has(id) };
      return registry;
    }, {});
  }

  Game.state = {
    gameState: "start",
    chapter: 1,
    runIndex: 1,
    maxPlayerHp: 50,
    playerHp: 50,
    gold: INITIAL_GOLD,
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
    enemyName: "敌人",
    enemy: null,
    enemyArmor: 0,
    enemyIntent: null,
    playerShield: 0,
    maxEnergy: 3,
    energy: 3,
    godPowerMax: 1,
    godPower: 1,
    turnEnergyLimit: 3,
    nextTurnEnergyBonus: 0,
    shuffleCount: 0,
    shuffleTriggeredThisTurn: false,
    pressureLevel: 0,
    pressureTurnDamage: 0,
    pressureEnergyPenaltyApplied: false,
    nextCardEffectMultiplier: 1,
    attackCardsDoubleThisTurn: false,
    echoFreeCardsThisTurn: false,
    pearlBoxNextDraw: false,
    pearlBoxLastAttackDrawn: 0,
    pearlBoxGodPowerRestored: 0,
    springFlowActive: false,
    arroganceEnergyPenalty: false,
    arroganceBonusQueue: [],
    cardsPlayedThisTurn: 0,
    crimsonPactActive: false,
    crimsonPactLifestealReady: false,
    skipNextEnemyAction: false,
    epicSkillUsedThisBattle: {},
    buffs: [],
    epicCardStatus: { nextCardDouble: false },
    statusEffects: {
      bleed: { stack: 0, duration: 0, stacks: [] },
      poison: { stack: 0, duration: 0, stacks: [] },
      weak: { stack: 0, duration: 0 },
      confuse: { stack: 0, duration: 0 },
      stun: { stack: 0, duration: 0 }
    },
    statusTickResult: null,
    epicRegistry: createEpicRegistry([]),
    epicCards: [],
    epicSlots: [],
    epicSkillsSeenThisBattle: [],
    epicPoolDepletedThisBattle: false,
    initialEpicOptions: [],
    initialEpicSelected: false,
    epicPurchasedThisRun: false,
    carryShieldIntoNextBattle: false,
    turn: 1,
    totalTurns: 1,
    hand: [],
    deck: Game.deckSystem.createInitialDeck(),
    discardPile: [],
    usedPile: [],
    usedCards: [],
    battleState: "idle",
    currentNodeType: "battle",
    shopOpen: false,
    forcedDeckManagement: false,
    pendingBattleType: null,
    battleCheckpoint: null,
    shopType: "normal",
    shopOffers: [],
    shopSellSelection: null,
    pharmacyOffers: [],
    arcaneMode: null,
    arcaneSelection: [],
    arcaneUsed: false,
    pendingBossReward: null,
    energySurgeObtained: false
  };

  Game.ui = {
    startScreen: document.getElementById("start-screen"),
    startGame: document.getElementById("start-game"),
    initialEpicScreen: document.getElementById("initial-epic-screen"),
    initialEpicOptions: document.getElementById("initial-epic-options"),
    initialEpicMessage: document.getElementById("initial-epic-message"),
    chapterScreen: document.getElementById("chapter-screen"),
    chapterClearedTitle: document.getElementById("chapter-cleared-title"),
    chapterStartTitle: document.getElementById("chapter-start-title"),
    chapterStartMessage: document.getElementById("chapter-start-message"),
    continueChapter: document.getElementById("continue-chapter"),
    gameRoot: document.getElementById("game-root"),
    playerCharacter: document.getElementById("player-character"),
    enemyCharacter: document.getElementById("enemy-character"),
    shieldDisplay: document.getElementById("shield-display"),
    playerStatusIcons: document.getElementById("player-status-icons"),
    battlePressurePanel: document.getElementById("battle-pressure-panel"),
    battlePressureLevel: document.getElementById("battle-pressure-level"),
    battleShuffleCount: document.getElementById("battle-shuffle-count"),
    battleFatigueDamage: document.getElementById("battle-fatigue-damage"),
    battleEnergyPenalty: document.getElementById("battle-energy-penalty"),
    playerHp: document.getElementById("player-hp"),
    playerMaxHp: document.getElementById("player-max-hp"),
    gold: document.getElementById("gold"),
    godPower: document.getElementById("god-power"),
    godPowerMax: document.getElementById("god-power-max"),
    godPowerLimit: document.getElementById("god-power-limit"),
    epicSkillArea: document.getElementById("epic-skill-area"),
    epicSkillStatusList: document.getElementById("epic-skill-status-list"),
    epicSkillSlots: document.getElementById("epic-skill-slots"),
    persistentHud: document.getElementById("persistent-hud"),
    hudHp: document.getElementById("hud-hp"),
    hudMaxHp: document.getElementById("hud-max-hp"),
    hudShield: document.getElementById("hud-shield"),
    hudHand: document.getElementById("hud-hand"),
    hudDeck: document.getElementById("hud-deck"),
    hudPressure: document.getElementById("hud-pressure"),
    hudShuffle: document.getElementById("hud-shuffle"),
    hudShuffleDamage: document.getElementById("hud-shuffle-damage"),
    hudStatus: document.getElementById("hud-status"),
    hudGodPower: document.getElementById("hud-god-power"),
    hudGodPowerMax: document.getElementById("hud-god-power-max"),
    hudGold: document.getElementById("hud-gold"),
    enemyHp: document.getElementById("enemy-hp"),
    enemyMaxHp: document.getElementById("enemy-max-hp"),
    enemyName: document.getElementById("enemy-name"),
    enemyArmor: document.getElementById("enemy-armor"),
    enemyIntent: document.getElementById("enemy-intent"),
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
    usedCount: document.getElementById("used-count"),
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
    openGlobalShop: document.getElementById("open-global-shop"),
    openHelp: document.getElementById("open-help"),
    helpPanel: document.getElementById("help-panel"),
    closeHelp: document.getElementById("close-help"),
    mapOverlay: document.getElementById("map-overlay"),
    closeMapOverlay: document.getElementById("close-map-overlay"),
    overlayMapFog: document.getElementById("overlay-map-fog"),
    overlayMapConnections: document.getElementById("overlay-map-connections"),
    overlayMapOptions: document.getElementById("overlay-map-options"),
    shopPanel: document.getElementById("shop-panel"),
    shopTitle: document.getElementById("shop-title"),
    shopMessage: document.getElementById("shop-message"),
    deckOverloadPanel: document.getElementById("deck-overload-panel"),
    deckOverloadCount: document.getElementById("deck-overload-count"),
    manageOverloadedDeck: document.getElementById("manage-overloaded-deck"),
    shopOptions: document.getElementById("shop-options"),
    epicShopSlot: document.getElementById("epic-shop-slot"),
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
    reviveCost: document.getElementById("revive-cost"),
    restartGame: document.getElementById("restart-game"),
    reviveGame: document.getElementById("revive-game")
  };

  Game.maxDeckSize = MAX_DECK_SIZE;
  Game.initialGold = INITIAL_GOLD;
  Game.epicSlotLimit = EPIC_SLOT_LIMIT;
  Game.createEpicRegistry = createEpicRegistry;

  Game.normalizeEpicSkill = function (card) {
    if (!card) return null;
    const skillId = card.id || (card.type === "amplify" ? "echo" : card.type);
    const baseSkill = Game.epicSkillDefinitions?.[skillId]
      ? Game.createEpicSkill(skillId)
      : {};
    const normalized = {
      ...baseSkill,
      ...card,
      id: skillId,
      rarity: "epic",
      isEpicSkill: true,
      godCost: Number.isFinite(card.godCost) ? card.godCost : (Number.isFinite(card.cost) ? card.cost : 1)
    };
    normalized.cost = normalized.godCost;
    return normalized;
  };

  Game.splitEpicCardsFromDeck = function (cards = []) {
    return cards.reduce((result, card) => {
      if (card?.rarity === "epic" || card?.bossExclusive || card?.isEpicSkill) {
        const normalized = Game.normalizeEpicSkill(card);
        if (normalized && !result.epicCards.some(epicCard => epicCard.id === normalized.id)) {
          result.epicCards.push(normalized);
        }
      } else {
        result.deck.push({ ...card });
      }
      return result;
    }, { deck: [], epicCards: [] });
  };

  Game.addEpicCard = function (card) {
    const state = Game.state;
    const normalized = Game.normalizeEpicSkill(card);
    if (!normalized) return false;
    if (Game.isEpicOwned(normalized.id)) return false;
    state.epicCards = state.epicCards || [];
    state.epicCards.push(normalized);
    Game.markEpicOwned(normalized.id);
    return true;
  };

  Game.ensureEpicRegistry = function () {
    const state = Game.state;
    const registry = state.epicRegistry || {};
    Object.keys(Game.epicSkillDefinitions || {}).forEach(id => {
      registry[id] = registry[id] || { owned: false };
      registry[id].owned = Boolean(registry[id].owned);
    });
    state.epicRegistry = registry;
    return registry;
  };

  Game.markEpicOwned = function (id) {
    const registry = Game.ensureEpicRegistry();
    if (!registry[id]) registry[id] = { owned: false };
    registry[id].owned = true;
  };

  Game.isEpicOwned = function (id) {
    const registry = Game.ensureEpicRegistry();
    return Boolean(registry[id]?.owned);
  };

  Game.syncEpicRegistryFromCards = function () {
    const state = Game.state;
    Game.ensureEpicRegistry();
    (state.epicCards || []).forEach(card => {
      const normalized = Game.normalizeEpicSkill(card);
      if (normalized?.id) Game.markEpicOwned(normalized.id);
    });
    return state.epicRegistry;
  };

  Game.syncEpicRegistryFromCards();

  Game.ownedEpicSkillIds = function () {
    const registry = Game.ensureEpicRegistry();
    return new Set(Object.entries(registry).filter(([, entry]) => entry.owned).map(([id]) => id));
  };

  Game.availableEpicSkillIds = function () {
    const registry = Game.ensureEpicRegistry();
    return Object.keys(Game.epicSkillDefinitions || {}).filter(id => !registry[id]?.owned);
  };

  Game.createEpicReward = function () {
    const availableIds = Game.availableEpicSkillIds();
    if (availableIds.length === 0) return null;
    const id = availableIds[Math.floor(Math.random() * availableIds.length)];
    return Game.createEpicSkill(id);
  };

  Game.hasEnergySurge = function () {
    const state = Game.state;
    if (state.energySurgeObtained) return true;
    const allCards = [
      ...(state.deck || []),
      ...(state.hand || []),
      ...(state.discardPile || []),
      ...(state.usedPile || [])
    ];
    return allCards.some(card => card?.id === "energy_surge" || card?.type === "energy_surge");
  };

  Game.canDropEnergySurge = function () {
    return !Game.hasEnergySurge();
  };

  Game.markEnergySurgeObtained = function () {
    Game.state.energySurgeObtained = true;
  };

  Game.createInitialEpicOptions = function () {
    const ids = Object.keys(Game.epicSkillDefinitions || {});
    const shuffledIds = [...ids].sort(() => Math.random() - 0.5);
    return shuffledIds.slice(0, Math.min(3, shuffledIds.length)).map(id => Game.createEpicSkill(id));
  };

  Game.enterMapAfterInitialEpicSelection = function (message = "初始史诗能力已觉醒，迷雾散开。") {
    const state = Game.state;
    const ui = Game.ui;

    state.gameState = "map";
    state.battleState = "map";
    state.mapLevel = 2;
    state.nodeInProgress = false;

    ui.initialEpicScreen.hidden = true;
    ui.startScreen.hidden = true;
    ui.gameRoot.hidden = false;
    ui.battleScreen.hidden = true;
    Game.map.show(message);
  };

  Game.renderInitialEpicSelection = function () {
    const state = Game.state;
    const ui = Game.ui;

    state.gameState = "initialEpicSelection";
    state.battleState = "initialEpicSelection";
    state.initialEpicOptions = Game.createInitialEpicOptions();

    ui.startScreen.hidden = true;
    ui.chapterScreen.hidden = true;
    ui.gameRoot.hidden = true;
    ui.initialEpicScreen.hidden = false;
    ui.initialEpicMessage.textContent = "从命运裂隙中选择一项力量，它将成为本局开端的核心能力。";
    ui.initialEpicOptions.innerHTML = "";

    state.initialEpicOptions.forEach(card => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `${Game.cardClass(card)} initial-epic-option`;
      button.innerHTML = Game.cardMarkup(card);
      button.addEventListener("click", () => Game.chooseInitialEpic(card, button));
      ui.initialEpicOptions.appendChild(button);
    });
  };

  Game.chooseInitialEpic = function (card, sourceElement) {
    const state = Game.state;
    const ui = Game.ui;
    if (state.gameState !== "initialEpicSelection" || state.initialEpicSelected) return;

    const normalized = Game.normalizeEpicSkill(card);
    if (!normalized) return;

    state.initialEpicSelected = true;
    ui.initialEpicMessage.textContent = `你获得了：${normalized.name}`;
    ui.initialEpicOptions.querySelectorAll("button").forEach(button => {
      button.disabled = true;
      if (button !== sourceElement) button.classList.add("not-selected");
    });
    sourceElement.classList.add("selected", "initial-epic-selected");
    ui.initialEpicScreen.classList.add("epic-choice-burst");
    document.body.classList.add("initial-epic-shake");

    const added = Game.addEpicCard(normalized);
    if (!added && !Game.isEpicOwned(normalized.id)) {
      state.epicCards[0] = normalized;
      Game.markEpicOwned(normalized.id);
    }

    Game.showCardAcquired(normalized, sourceElement);
    Game.UILayer.renderGodPowerUI();
    Game.UILayer.renderEpicCardsUI();
    Game.UILayer.renderStatusUI();

    window.setTimeout(() => {
      document.body.classList.remove("initial-epic-shake");
      ui.initialEpicScreen.classList.remove("epic-choice-burst");
      Game.enterMapAfterInitialEpicSelection(`你获得了：${normalized.name}。选择你的第一条路线。`);
      Game.updateDisplay();
    }, 950);
  };

  Game.StateLayer = {
    get state() {
      return Game.state;
    },

    player() {
      const state = Game.state;
      return {
        hp: state.playerHp,
        maxHp: state.maxPlayerHp,
        armor: state.playerShield,
        energy: state.energy,
        maxEnergy: state.maxEnergy,
        godPower: state.godPower,
        godPowerMax: state.godPowerMax
      };
    },

    deck() {
      const state = Game.state;
      return {
        deck: state.deck,
        hand: state.hand,
        discardPile: state.discardPile,
        usedCards: [],
        shuffleCount: state.shuffleCount,
        fatigueDamage: Game.renderFatigueDamage()
      };
    }
  };

  Game.GodPowerSystem = {
    init(runIndex = 1) {
      const state = Game.state;
      state.godPowerMax = Math.max(1, Number(runIndex) || 1);
      state.godPower = state.godPowerMax;
      this.syncUI();
    },

    resetBattle() {
      const state = Game.state;
      state.godPower = state.godPowerMax;
      this.syncUI();
    },

    canUse(amount = 1) {
      const state = Game.state;
      return state.battleState === "playing"
        && state.playerHp > 0
        && !state.mapOverlayOpen
        && !state.statusEffects?.stun?.stack
        && state.godPower >= amount;
    },

    use(amount = 1) {
      const state = Game.state;
      const cost = Math.max(0, amount);
      if (!this.canUse(cost)) return false;
      state.godPower = Math.max(0, state.godPower - cost);
      this.flash();
      this.syncUI();
      return true;
    },

    syncUI() {
      const state = Game.state;
      const ui = Game.ui || {};
      if (ui.godPower) ui.godPower.textContent = state.godPower;
      if (ui.godPowerMax) ui.godPowerMax.textContent = state.godPowerMax;
      if (ui.godPowerLimit) ui.godPowerLimit.textContent = state.godPowerMax;
      if (ui.hudGodPower) ui.hudGodPower.textContent = state.godPower;
      if (ui.hudGodPowerMax) ui.hudGodPowerMax.textContent = state.godPowerMax;
    },

    flash() {
      const targets = [Game.ui?.epicSkillArea, Game.ui?.hudGodPower].filter(Boolean);
      targets.forEach(target => {
        target.classList.remove("god-power-flash");
        void target.offsetWidth;
        target.classList.add("god-power-flash");
        window.setTimeout(() => target.classList.remove("god-power-flash"), 520);
      });
    }
  };

  Game.EpicSkillSystem = {
    normalize: Game.normalizeEpicSkill,
    add: Game.addEpicCard,

    ownedPool() {
      return (Game.state.epicCards || [])
        .map(card => Game.normalizeEpicSkill(card))
        .filter(Boolean);
    },

    ensureSlots() {
      const state = Game.state;
      state.epicSlots = Array.isArray(state.epicSlots) ? state.epicSlots : [];
      while (state.epicSlots.length < EPIC_SLOT_LIMIT) state.epicSlots.push(null);
      if (state.epicSlots.length > EPIC_SLOT_LIMIT) state.epicSlots.length = EPIC_SLOT_LIMIT;
      state.epicSkillsSeenThisBattle = Array.isArray(state.epicSkillsSeenThisBattle)
        ? state.epicSkillsSeenThisBattle
        : [];
      return state.epicSlots;
    },

    prepareBattleSlots() {
      const state = Game.state;
      state.epicSlots = Array.from({ length: EPIC_SLOT_LIMIT }, () => null);
      state.epicSkillsSeenThisBattle = [];
      state.epicPoolDepletedThisBattle = false;
      return this.refillSlots();
    },

    availableForBattle() {
      const state = Game.state;
      this.ensureSlots();
      const seen = new Set(state.epicSkillsSeenThisBattle || []);
      const active = new Set((state.epicSlots || []).filter(Boolean).map(card => card.id));
      return this.ownedPool().filter(card => !seen.has(card.id) && !active.has(card.id));
    },

    drawNextSkillForSlot(index) {
      const state = Game.state;
      this.ensureSlots();
      if (state.epicSlots[index]) return state.epicSlots[index];
      const available = this.availableForBattle();
      if (available.length === 0) {
        state.epicPoolDepletedThisBattle = true;
        return null;
      }
      const card = available[Math.floor(Math.random() * available.length)];
      state.epicSlots[index] = card;
      state.epicSkillsSeenThisBattle.push(card.id);
      return card;
    },

    refillSlots() {
      const state = Game.state;
      const slots = this.ensureSlots();
      let refilled = 0;
      slots.forEach((card, index) => {
        if (!card && this.drawNextSkillForSlot(index)) refilled += 1;
      });
      state.epicPoolDepletedThisBattle = this.availableForBattle().length === 0
        && state.epicSlots.some(slotCard => !slotCard);
      this.renderCardsUI();
      this.renderStatusUI();
      return refilled;
    },

    markSlotUsed(index) {
      const state = Game.state;
      this.ensureSlots();
      const card = state.epicSlots[index];
      if (!card) return null;
      state.epicSkillUsedThisBattle = {
        ...(state.epicSkillUsedThisBattle || {}),
        [card.id]: true
      };
      state.epicSlots[index] = null;
      return card;
    },

    isDepleted() {
      const state = Game.state;
      return this.availableForBattle().length === 0
        && this.ensureSlots().some(card => !card)
        && (state.epicSkillsSeenThisBattle || []).length > 0;
    },

    status(card) {
      const state = Game.state;
      if (!card) return { key: "empty", label: "空槽" };
      const cost = Number.isFinite(card.godCost) ? card.godCost : 1;
      const skillId = card.id || (card.type === "amplify" ? "echo" : card.type);
      if (skillId === "supreme_mana" && state.epicSkillUsedThisBattle?.supreme_mana) {
        return { key: "used", label: "已使用" };
      }
      if (state.battleState !== "playing") return { key: "cooldown", label: "冷却" };
      if (!Game.GodPowerSystem.canUse(cost)) return { key: "cooldown", label: "冷却" };
      return { key: "ready", label: "可用" };
    },

    canUse(index) {
      const card = Game.state.epicSlots?.[index];
      return this.status(card).key === "ready";
    },

    use(index) {
      return Game.combatEngine.useEpicCard(index);
    },

    renderCardsUI() {
      const state = Game.state;
      const ui = Game.ui;
      if (!ui.epicSkillSlots) return;

      ui.epicSkillSlots.innerHTML = "";
      for (let index = 0; index < EPIC_SLOT_LIMIT; index++) {
        this.ensureSlots();
        const card = state.epicSlots[index];
        const skillStatus = this.status(card);
        const slot = document.createElement(card ? "button" : "div");
        slot.className = card
          ? `${Game.cardClass(card)} epic-skill-card ${skillStatus.key}`
          : "epic-skill-empty";

        if (!card) {
          const depleted = this.isDepleted();
          slot.classList.toggle("depleted", depleted);
          slot.innerHTML = `<span class="epic-slot-label">Slot ${index + 1}</span><strong>${depleted ? "史诗卡已用尽" : "空槽位"}</strong><small>${depleted ? "本场战斗没有可补给史诗卡" : "等待史诗补给"}</small>`;
          ui.epicSkillSlots.appendChild(slot);
          continue;
        }

        if (!card) {
          slot.innerHTML = `<span class="epic-slot-label">Slot ${index + 4}</span><strong>空槽位</strong><small>等待获得史诗技能</small>`;
          ui.epicSkillSlots.appendChild(slot);
          continue;
        }

        slot.type = "button";
        slot.innerHTML = `<span class="epic-slot-label">Slot ${index + 1}</span><span class="epic-skill-state ${skillStatus.key}">${skillStatus.label}</span>${Game.cardMarkup(card)}`;
        const cost = Number.isFinite(card.godCost) ? card.godCost : 1;
        slot.disabled = skillStatus.key !== "ready";
        slot.title = skillStatus.key === "ready" ? "消耗神力发动史诗技能" : `${card.name}：${skillStatus.label}`;
        slot.addEventListener("click", () => {
          const result = this.use(index);
          if (!result?.ok) {
            if (result?.message) Game.ui.message.textContent = result.message;
            return;
          }
          Game.showCardAcquired(card, slot);
          slot.classList.add("epic-skill-cast");
          slot.disabled = true;
          const effectMessages = {
            echo: "下一张卡效果×2，且本回合所有卡牌不消耗能量。",
            fate_barrier: "获得5点护甲后将当前护甲翻倍，并清除中毒。",
            crimson_pact: "自身获得1层流血；流血期间伤害+3，下一次造成伤害会回复等额生命。",
            supreme_mana: "敌人将跳过下一次行动，你获得额外行动节奏。",
            dimensional_blade: "本回合所有攻击卡伤害×2。",
            fate_crystal: result.epicEffectResult
              ? `消耗 ${result.epicEffectResult.spentEnergy} 点能量，造成 ${result.epicEffectResult.damage} 点伤害，回复 ${result.epicEffectResult.heal} 点生命，获得 ${result.epicEffectResult.block} 点护甲。`
              : "消耗当前所有能量，根据能量触发命运水晶效果。",
      pearl_box: "下一回合将优先抽取攻击牌；若抽到至少4张攻击牌，回复1点神力。"
            ,
            trample: result.epicEffectResult
              ? `破坏 ${result.epicEffectResult.totalArmorDestroyed} 点护甲并造成等量伤害。${result.epicEffectResult.backlash > 0 ? `护甲损耗不足，自己受到 ${result.epicEffectResult.backlash} 点伤害。` : `护甲损耗充足，获得 ${result.epicEffectResult.bonusArmor} 点护甲。`}`
              : "破坏双方护甲，并按破坏护甲总值造成伤害。",
            spring_flow: "本回合治疗卡不消耗能量，治疗会转化为护甲。",
            arrogance: result.epicEffectResult
              ? `清除负面状态，本场能量-1，并开启两段攻击窗口：${result.epicEffectResult.bonusQueue.join(" / ")}。`
              : "清除负面状态并开启本回合爆发窗口。"
          };
          Game.ui.message.textContent = `史诗技能发动：${card.name}，消耗 ${result.godCost ?? cost} 点神力。${effectMessages[result.skillId] || ""}`;
          if (result.phaseTransition) {
            Game.playBossPhaseTransitionEffect?.(result.phaseTransition);
            Game.playStatusApplyEffects(["stun"]);
            Game.ui.message.textContent += ` ${result.phaseTransition.message}`;
          }
          Game.UILayer.renderGodPowerUI();
          Game.UILayer.renderStatusUI();
          window.setTimeout(() => Game.UILayer.renderEpicCardsUI(), 360);
        });
        ui.epicSkillSlots.appendChild(slot);
      }
    },

    renderStatusUI() {
      const ui = Game.ui;
      if (!ui.epicSkillStatusList) return;
      ui.epicSkillStatusList.innerHTML = "";
      this.ensureSlots();
      (Game.state.epicSlots || []).filter(Boolean).forEach(card => {
        const skillStatus = this.status(card);
        const item = document.createElement("span");
        item.className = `epic-skill-status ${skillStatus.key}`;
        item.textContent = `${card.name}：${skillStatus.label}`;
        ui.epicSkillStatusList.appendChild(item);
      });
      if ((Game.state.epicSlots || []).filter(Boolean).length === 0) {
        ui.epicSkillStatusList.textContent = this.isDepleted() ? "史诗卡已用尽" : "暂无可用史诗技能";
        return;
      }
      if ((Game.state.epicCards || []).length === 0) {
        ui.epicSkillStatusList.textContent = "暂无史诗技能";
      }
    }
  };

  Game.statusIconDefinitions = {
    bleed: {
      icon: "🩸",
      name: "流血",
      theme: "bleed",
      tooltip: "每回合开始受到无视护甲伤害。每层1点伤害，最多5层，持续3回合。"
    },
    poison: {
      icon: "☠️",
      name: "中毒",
      theme: "poison",
      tooltip: "每回合结束受到伤害。对护甲造成双倍破坏，持续2回合。"
    },
    weak: {
      icon: "💢",
      name: "虚弱",
      theme: "weak",
      tooltip: "玩家造成伤害 -2，持续2回合。"
    },
    confuse: {
      icon: "😵",
      name: "困惑",
      theme: "confuse",
      tooltip: "能量 -1，持续1回合。"
    },
    stun: {
      icon: "💫",
      name: "眩晕",
      theme: "stun",
      tooltip: "无法使用卡牌，等同跳过一个行动回合。"
    }
  };

  Game.getStatusDisplayData = function () {
    const effects = Game.state.statusEffects || {};
    return Object.entries(Game.statusIconDefinitions).map(([type, definition]) => {
      const effect = effects[type] || {};
      const stack = Array.isArray(effect.stacks) ? effect.stacks.length : (effect.stack || 0);
      const duration = Array.isArray(effect.stacks)
        ? (effect.stacks.length > 0 ? Math.max(...effect.stacks.map(item => item.duration || 0)) : 0)
        : (effect.duration || 0);
      return { type, ...definition, stack, duration, active: stack > 0 || duration > 0 };
    });
  };

  Game.renderPlayerStatusIcons = function () {
    const container = Game.ui.playerStatusIcons;
    if (!container) return;

    const statuses = Game.getStatusDisplayData().filter(status => status.active);
    container.innerHTML = "";

    if (statuses.length === 0) {
      const empty = document.createElement("span");
      empty.className = "status-empty";
      empty.textContent = "无异常";
      container.appendChild(empty);
      return;
    }

    statuses.forEach(status => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `status-icon ${status.theme}`;
      button.setAttribute("aria-label", `${status.name}：${status.tooltip}`);
      button.innerHTML = `
        <span class="status-emoji" aria-hidden="true">${status.icon}</span>
        <span class="status-stack">x${status.stack || 1}</span>
        <span class="status-duration">${status.duration}回合</span>
        <span class="status-tooltip" role="tooltip">
          <strong>${status.icon} ${status.name}</strong>
          <span>${status.tooltip}</span>
          <small>层数：${status.stack || 1} · 剩余：${status.duration}回合</small>
        </span>
      `;
      container.appendChild(button);
    });
  };

  Game.UILayer = {
    renderGodPowerUI() {
      Game.GodPowerSystem.syncUI();
    },

    renderEpicCardsUI() {
      Game.EpicSkillSystem.renderCardsUI();
    },

    renderStatusUI() {
      Game.renderPlayerStatusIcons();
      Game.EpicSkillSystem.renderStatusUI();
    },

    renderAll() {
      this.renderGodPowerUI();
      this.renderEpicCardsUI();
      this.renderStatusUI();
    }
  };

  Game.totalDeckSize = function () {
    const state = Game.state;
    return state.deck.length + state.hand.length + state.discardPile.length;
  };

  Game.isDeckOverloaded = function () {
    return Game.totalDeckSize() > MAX_DECK_SIZE;
  };

  Game.showDeckOverload = function (battleType) {
    const state = Game.state;
    state.pendingBattleType = battleType;
    state.forcedDeckManagement = true;
    if (Game.ui.deckOverloadCount) Game.ui.deckOverloadCount.textContent = Game.totalDeckSize();
    if (Game.ui.deckOverloadPanel) Game.ui.deckOverloadPanel.hidden = false;
    Game.ui.message.textContent = `卡组过载：当前 ${Game.totalDeckSize()} / ${MAX_DECK_SIZE}。必须减少至50张或以下才能进入战斗。`;
    Game.shop.open("management", { forced: true });
    Game.updateDisplay();
    return true;
  };

  Game.tryContinuePendingBattle = function () {
    const state = Game.state;
    if (!state.forcedDeckManagement || Game.isDeckOverloaded()) return false;

    const battleType = state.pendingBattleType || "battle";
    state.forcedDeckManagement = false;
    state.pendingBattleType = null;
    if (Game.ui.deckOverloadPanel) Game.ui.deckOverloadPanel.hidden = true;
    if (state.shopOpen) Game.shop.leave({ force: true });
    Game.battle.startBattle(battleType);
    return true;
  };

  Game.calculateGoldReward = function () {
    const state = Game.state;
    const enemy = state.enemy || {};
    const hpScore = Math.floor((state.enemyMaxHp || 30) / 10);
    const damageSource = enemy.damage || enemy.damageMax || (state.currentNodeType === "boss" ? 9 : 5);
    const damageScore = Math.max(0, Math.floor(damageSource / 2));
    const typeBonus = state.currentNodeType === "boss" ? 70 : state.currentNodeType === "elite" ? 25 : 0;
    const pressureBonus = Math.max(0, (state.pressureLevel || 1) - 1) * 5;
    return 30 + hpScore + damageScore + typeBonus + pressureBonus;
  };

  Game.renderEpicSkills = function () {
    Game.UILayer.renderEpicCardsUI();
    Game.UILayer.renderStatusUI();
  };

  Game.renderFatigueDamage = function () {
    const shuffleCount = Math.max(0, Game.state.shuffleCount || 0);
    if (shuffleCount <= 0) return 0;
    if (shuffleCount >= 5) return 10;
    return shuffleCount;
  };

  Game.syncPressureState = function () {
    const state = Game.state;
    const shuffleCount = Math.max(0, state.shuffleCount || 0);
    const fatigueDamage = Game.renderFatigueDamage();
    state.pressureLevel = shuffleCount;
    state.fatigueDamage = fatigueDamage;
    state.pressureTurnDamage = state.battleState === "playing" ? fatigueDamage : 0;
    return {
      pressureLevel: state.pressureLevel,
      shuffleCount,
      fatigueDamage,
      energyPenaltyApplied: Boolean(state.pressureEnergyPenaltyApplied)
    };
  };

  Game.updatePressureUI = function () {
    const ui = Game.ui;
    const pressure = Game.syncPressureState();

    if (ui.battlePressureLevel) ui.battlePressureLevel.textContent = pressure.pressureLevel;
    if (ui.battleShuffleCount) ui.battleShuffleCount.textContent = pressure.shuffleCount;
    if (ui.battleFatigueDamage) ui.battleFatigueDamage.textContent = pressure.fatigueDamage;
    if (ui.battleEnergyPenalty) ui.battleEnergyPenalty.textContent = pressure.energyPenaltyApplied ? "已触发" : "未触发";
    if (ui.hudPressure) ui.hudPressure.textContent = pressure.pressureLevel;
    if (ui.hudShuffle) ui.hudShuffle.textContent = pressure.shuffleCount;
    if (ui.hudShuffleDamage) ui.hudShuffleDamage.textContent = pressure.fatigueDamage;
    ui.battlePressurePanel?.classList.toggle("active-pressure", pressure.shuffleCount > 0);
    return pressure;
  };

  Game.enemyBackgroundClass = function () {
    const state = Game.state;
    const enemyId = state.enemy?.id;
    const enemyName = state.enemyName || "";
    if (enemyId === "fate_guard" || enemyName.includes("命运守卫")) return "enemy-bg-fate-guard";
    if (enemyId === "fate_wizard" || enemyName.includes("命运巫师")) return "enemy-bg-fate-wizard";
    if (enemyId === "fate_warrior" || enemyName.includes("命运战士")) return "enemy-bg-fate-warrior";
    if (enemyId === "wolf_fang_guard" || enemyName.includes("狼牙护卫")) return "enemy-bg-wolf-fang";
    if (enemyId === "skeleton_king" || enemyName.includes("骷髅王")) return "enemy-bg-skeleton-king";
    return "enemy-bg-default";
  };

  Game.syncBattleBackgrounds = function () {
    const player = Game.ui.playerCharacter;
    const enemy = Game.ui.enemyCharacter;
    if (player) player.classList.add("player-hero-bg");
    if (!enemy) return;
    enemy.classList.remove(
      "enemy-bg-default",
      "enemy-bg-fate-guard",
      "enemy-bg-fate-wizard",
      "enemy-bg-fate-warrior",
      "enemy-bg-wolf-fang",
      "enemy-bg-skeleton-king"
    );
    enemy.classList.add(Game.enemyBackgroundClass());
  };

  Game.updateDisplay = function () {
    const state = Game.state;
    const ui = Game.ui;

    ui.playerHp.textContent = state.playerHp;
    ui.playerMaxHp.textContent = state.maxPlayerHp;
    ui.gold.textContent = state.gold;
    ui.enemyHp.textContent = state.enemyHp;
    ui.enemyMaxHp.textContent = state.enemyMaxHp;
    if (ui.enemyName) ui.enemyName.textContent = state.enemyName || "敌人";
    if (ui.enemyArmor) ui.enemyArmor.textContent = state.enemyArmor || 0;
    if (ui.enemyIntent) ui.enemyIntent.textContent = state.enemyIntent?.text || "Intent：观察中";
    Game.syncBattleBackgrounds();
    ui.shield.textContent = state.playerShield;
    ui.energy.textContent = state.energy;
    ui.energyMax.textContent = state.turnEnergyLimit;
    Game.UILayer.renderGodPowerUI();
    ui.hudHp.textContent = state.playerHp;
    ui.hudMaxHp.textContent = state.maxPlayerHp;
    ui.hudShield.textContent = state.playerShield;
    ui.hudHand.textContent = state.hand.length;
    ui.hudDeck.textContent = state.deck.length;
    Game.updatePressureUI();
    ui.hudGold.textContent = state.gold;
    Game.UILayer.renderEpicCardsUI();
    Game.UILayer.renderStatusUI();

    let battleLabel = "Battle";
    if (state.currentNodeType === "elite") battleLabel = "Elite";
    if (state.currentNodeType === "boss") battleLabel = "💀 BOSS战";
    ui.turn.textContent = `${battleLabel} ${state.battleNumber} · Turn ${state.turn}`;
    const usedPileCount = state.usedPile?.length || 0;
    ui.collectionCount.textContent = Game.totalDeckSize();
    ui.deckCount.textContent = state.deck.length;
    ui.discardCount.textContent = state.discardPile.length;
    if (ui.usedCount) ui.usedCount.textContent = usedPileCount;

    const canInspectMap = ["playing", "pharmacy", "arcane_table"].includes(state.battleState);
    ui.openMapOverlay.hidden = state.mapOverlayOpen || state.shopOpen || !canInspectMap;
    ui.openGlobalShop.hidden = !["map", "battle", "arcane_table"].includes(state.gameState);
    ui.openGlobalShop.disabled = !Game.shop.canOpen();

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
    cardElement.className = `${Game.cardClass(card)} card-acquired`;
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
    const targetElement = card.isEpicSkill || card.rarity === "epic"
      ? (Game.ui.hudGodPower || Game.ui.epicSkillArea || Game.ui.hand)
      : Game.ui.hand;
    const target = elementCenter(targetElement, viewportWidth / 2, viewportHeight - 105);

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
    const sign = type === "damage" || type === "poison-damage" || type === "bleed-damage" ? "-" : "+";
    number.className = `combat-number ${type}`;
    number.textContent = `${sign}${value}`;
    target.appendChild(number);
    window.setTimeout(() => number.remove(), 780);
  };

  Game.playPoisonEffect = function (damage = 0) {
    const target = Game.ensureVfxTarget(Game.ui.playerCharacter);
    replayUiAnimation(target, "player-poisoned");
    if (damage > 0) Game.showCombatNumber(target, damage, "poison-damage");
  };

  Game.playBleedEffect = function (damage = 0) {
    const target = Game.ensureVfxTarget(Game.ui.playerCharacter);
    replayUiAnimation(target, "player-bleeding");
    if (damage > 0) Game.showCombatNumber(target, damage, "bleed-damage");
  };

  Game.playWeakEffect = function () {
    replayUiAnimation(Game.ensureVfxTarget(Game.ui.playerCharacter), "player-weakened");
    Game.showStatusHint("虚弱", "weak");
  };

  Game.playConfuseEffect = function () {
    replayUiAnimation(Game.ensureVfxTarget(Game.ui.playerCharacter), "player-confused");
    Game.showStatusHint("困惑", "confuse");
  };

  Game.playStunEffect = function () {
    replayUiAnimation(Game.ensureVfxTarget(Game.ui.playerCharacter), "player-stunned");
    Game.showStatusHint("眩晕", "stun");
  };

  Game.showStatusHint = function (text, type) {
    const target = Game.ensureVfxTarget(Game.ui.playerCharacter);
    const hint = document.createElement("span");
    hint.className = `combat-number status-hint ${type}`;
    hint.textContent = text;
    target.appendChild(hint);
    window.setTimeout(() => hint.remove(), 820);
  };

  Game.playStatusApplyEffects = function (statuses = []) {
    statuses.forEach(status => {
      if (status === "poison") Game.playPoisonEffect(0);
      if (status === "bleed") Game.playBleedEffect(0);
      if (status === "weak") Game.playWeakEffect();
      if (status === "confuse") Game.playConfuseEffect();
      if (status === "stun") Game.playStunEffect();
    });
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
    if (healedAmount > 0 && state.springFlowActive && !options.skipSpringFlowArmor) {
      const armorGain = Math.ceil(healedAmount / 2);
      state.playerShield += armorGain;
      state.lastSpringFlowArmor = armorGain;
      Game.triggerCardEffect("block", armorGain);
    } else {
      state.lastSpringFlowArmor = 0;
    }
    return healedAmount;
  };

  Game.applyCardEffect = function (cardType, amount) {
    const state = Game.state;

    if (cardType === "attack") {
      const actualDamage = Math.min(amount, state.enemyHp);
      state.enemyHp = Math.max(0, state.enemyHp - amount);
      Game.triggerCardEffect("attack", actualDamage);
      Game.combatEngine?.resolveEnemyDefeat?.();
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

  Game.triggerStatusDamage = function (statusType, damage) {
    if (statusType === "poison") {
      Game.playPoisonEffect(damage);
      return;
    }
    if (statusType === "bleed") {
      Game.playBleedEffect(damage);
      return;
    }
    Game.triggerPlayerDamage(damage);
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
      button.className = Game.cardClass(card);
      button.innerHTML = Game.cardMarkup(card);
      const stunned = Boolean(state.statusEffects?.stun?.stack);
      const freeBySpringFlow = Boolean(state.springFlowActive && card.type === "heal");
      button.disabled = stunned || (!freeBySpringFlow && card.cost > state.energy);

      if (stunned) button.title = "眩晕中，无法使用卡牌";
      else if (button.disabled) button.title = "能量不足";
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

  Game.openHelpPanel = function () {
    if (!Game.ui.helpPanel) return;
    Game.ui.helpPanel.hidden = false;
    document.body.classList.add("help-open");
    Game.ui.closeHelp?.focus();
  };

  Game.closeHelpPanel = function () {
    if (!Game.ui.helpPanel) return;
    Game.ui.helpPanel.hidden = true;
    document.body.classList.remove("help-open");
    Game.ui.openHelp?.focus();
  };

  Game.resetRunCombatState = function () {
    const state = Game.state;
    state.playerShield = 0;
    state.statusEffects = Game.combatEngine?.StatusLayer?.createEmpty ? Game.combatEngine.StatusLayer.createEmpty() : {
      bleed: { stack: 0, duration: 0, stacks: [] },
      poison: { stack: 0, duration: 0, stacks: [] },
      weak: { stack: 0, duration: 0 },
      confuse: { stack: 0, duration: 0 },
      stun: { stack: 0, duration: 0 }
    };
    state.statusTickResult = null;
    state.shuffleCount = 0;
    state.shuffleTriggeredThisTurn = false;
    state.pressureLevel = 0;
    state.pressureTurnDamage = 0;
    state.pressureEnergyPenaltyApplied = false;
    state.nextTurnEnergyBonus = 0;
    state.nextCardEffectMultiplier = 1;
    state.attackCardsDoubleThisTurn = false;
    state.echoFreeCardsThisTurn = false;
    state.pearlBoxNextDraw = false;
    state.pearlBoxLastAttackDrawn = 0;
    state.pearlBoxGodPowerRestored = 0;
    state.springFlowActive = false;
    state.arroganceEnergyPenalty = false;
    state.arroganceBonusQueue = [];
    state.cardsPlayedThisTurn = 0;
    state.crimsonPactActive = false;
    state.crimsonPactLifestealReady = false;
    state.skipNextEnemyAction = false;
    state.epicSkillUsedThisBattle = {};
    state.epicSlots = [];
    state.epicSkillsSeenThisBattle = [];
    state.epicPoolDepletedThisBattle = false;
    state.buffs = [];
    state.epicCardStatus = { nextCardDouble: false };
  };

  Game.completeRun = function () {
    const state = Game.state;
    state.runIndex = Math.max(1, state.runIndex || 1) + 1;
    state.maxPlayerHp += 10;
    state.playerHp = state.maxPlayerHp;
    state.godPowerMax += 1;
    state.godPower = state.godPowerMax;
    Game.resetRunCombatState();
    Game.GodPowerSystem?.syncUI();
    return {
      runIndex: state.runIndex,
      maxHp: state.maxPlayerHp,
      godPowerMax: state.godPowerMax
    };
  };

  Game.saveChapterProgress = function () {
    const state = Game.state;
    const saveData = {
      version: 1,
      chapter: state.chapter,
      runIndex: state.runIndex,
      hp: state.playerHp,
      maxHp: state.maxPlayerHp,
      gold: state.gold,
      shield: state.playerShield,
      energy: state.energy,
      maxEnergy: state.maxEnergy,
      godPower: state.godPower,
      godPowerMax: state.godPowerMax,
      turnEnergyLimit: state.turnEnergyLimit,
      nextTurnEnergyBonus: state.nextTurnEnergyBonus,
      nextCardEffectMultiplier: state.nextCardEffectMultiplier,
      buffs: [...state.buffs],
      epicCardStatus: { ...(state.epicCardStatus || {}) },
      epicRegistry: JSON.parse(JSON.stringify(Game.ensureEpicRegistry())),
      deck: state.deck.map(card => ({ ...card })),
      epicCards: state.epicCards.map(card => ({ ...Game.normalizeEpicSkill(card) })),
      epicPurchasedThisRun: state.epicPurchasedThisRun,
      energySurgeObtained: state.energySurgeObtained || Game.hasEnergySurge(),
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
    ui.chapterStartMessage.textContent = `即将进入第 ${state.chapter} 章 / Run ${state.runIndex}。最大生命已提升至 ${state.maxPlayerHp}，生命已完全恢复；神力上限 ${state.godPowerMax}。卡组、金币与史诗技能将继续继承。`;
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
    const migratedCards = Game.splitEpicCardsFromDeck(saveData.deck);
    const savedEpicCards = Array.isArray(saveData.epicCards)
      ? saveData.epicCards.map(card => Game.normalizeEpicSkill(card)).filter(Boolean)
      : [];
    const loadedEpicCards = [...savedEpicCards, ...migratedCards.epicCards].reduce((cards, card) => {
      if (card && !cards.some(existingCard => existingCard.id === card.id)) cards.push(card);
      return cards;
    }, []);
    const loadedEpicRegistry = saveData.epicRegistry && typeof saveData.epicRegistry === "object"
      ? createEpicRegistry(Object.entries(saveData.epicRegistry).filter(([, entry]) => entry?.owned).map(([id]) => id))
      : createEpicRegistry(loadedEpicCards.map(card => card.id || (card.type === "amplify" ? "echo" : card.type)));
    const loadedEnergySurgeObtained = Boolean(
      saveData.energySurgeObtained
      || migratedCards.deck.some(card => card?.id === "energy_surge" || card?.type === "energy_surge")
    );

    Object.assign(Game.state, {
      gameState: "chapter",
      chapter: saveData.chapter,
      runIndex: saveData.runIndex || saveData.chapter,
      maxPlayerHp: loadedMaxHp,
      playerHp: Math.min(loadedMaxHp, loadedHp),
      gold: Math.max(0, saveData.gold || 0),
      playerShield: Math.max(0, saveData.shield || 0),
      energy: saveData.energy ?? 3,
      maxEnergy: saveData.maxEnergy ?? 3,
      godPowerMax: Math.max(1, saveData.godPowerMax || saveData.chapter || 1),
      godPower: Math.max(0, Math.min(Math.max(1, saveData.godPowerMax || saveData.chapter || 1), saveData.godPower ?? saveData.godPowerMax ?? 1)),
      turnEnergyLimit: saveData.turnEnergyLimit ?? 3,
      nextTurnEnergyBonus: saveData.nextTurnEnergyBonus ?? 0,
      shuffleCount: 0,
      shuffleTriggeredThisTurn: false,
      pressureLevel: 0,
      pressureTurnDamage: 0,
      pressureEnergyPenaltyApplied: false,
      statusEffects: Game.combatEngine?.StatusLayer?.createEmpty ? Game.combatEngine.StatusLayer.createEmpty() : undefined,
      statusTickResult: null,
      nextCardEffectMultiplier: saveData.nextCardEffectMultiplier === 2 ? 2 : 1,
      attackCardsDoubleThisTurn: false,
      echoFreeCardsThisTurn: false,
      pearlBoxNextDraw: false,
      pearlBoxLastAttackDrawn: 0,
      pearlBoxGodPowerRestored: 0,
      springFlowActive: false,
      arroganceEnergyPenalty: false,
      arroganceBonusQueue: [],
      cardsPlayedThisTurn: 0,
      crimsonPactActive: false,
      crimsonPactLifestealReady: false,
      skipNextEnemyAction: false,
      epicSkillUsedThisBattle: {},
      buffs: Array.isArray(saveData.buffs) ? [...saveData.buffs] : [],
      epicCardStatus: saveData.nextCardEffectMultiplier === 2 ? { nextCardDouble: true } : { nextCardDouble: false },
      epicRegistry: loadedEpicRegistry,
      epicCards: loadedEpicCards,
      epicSlots: [],
      epicSkillsSeenThisBattle: [],
      epicPoolDepletedThisBattle: false,
      initialEpicOptions: [],
      initialEpicSelected: loadedEpicCards.length > 0,
      epicPurchasedThisRun: Boolean(saveData.epicPurchasedThisRun),
      energySurgeObtained: loadedEnergySurgeObtained,
      deck: migratedCards.deck,
      hand: [],
      discardPile: [],
      usedPile: [],
      usedCards: [],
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
      energySurgeObtained: state.energySurgeObtained || Game.hasEnergySurge(),
      enemy: null,
      enemyName: "敌人",
      enemyArmor: 0,
      enemyIntent: null,
      shopOpen: false,
      forcedDeckManagement: false,
      pendingBattleType: null,
      shopOffers: [],
      shopSellSelection: null,
      carryShieldIntoNextBattle: true
    });

    Game.syncEpicRegistryFromCards();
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
    state.epicPurchasedThisRun = false;
    state.godPower = state.godPowerMax;
    state.gameState = "map";
    state.battleState = "map";

    Game.map.generate();
    ui.chapterScreen.hidden = true;
    ui.initialEpicScreen.hidden = true;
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
      runIndex: 1,
      maxPlayerHp: 50,
      playerHp: 50,
      gold: INITIAL_GOLD,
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
      enemyName: "敌人",
      enemy: null,
      enemyArmor: 0,
      enemyIntent: null,
      playerShield: 0,
      energy: state.maxEnergy,
      turnEnergyLimit: state.maxEnergy,
      godPowerMax: 1,
      godPower: 1,
      nextTurnEnergyBonus: 0,
      shuffleCount: 0,
      shuffleTriggeredThisTurn: false,
      pressureLevel: 0,
      pressureTurnDamage: 0,
      pressureEnergyPenaltyApplied: false,
      statusEffects: Game.combatEngine?.StatusLayer?.createEmpty ? Game.combatEngine.StatusLayer.createEmpty() : {
        bleed: { stack: 0, duration: 0, stacks: [] },
        poison: { stack: 0, duration: 0, stacks: [] },
        weak: { stack: 0, duration: 0 },
        confuse: { stack: 0, duration: 0 },
        stun: { stack: 0, duration: 0 }
      },
      statusTickResult: null,
      nextCardEffectMultiplier: 1,
      attackCardsDoubleThisTurn: false,
      echoFreeCardsThisTurn: false,
      pearlBoxNextDraw: false,
      pearlBoxLastAttackDrawn: 0,
      pearlBoxGodPowerRestored: 0,
      springFlowActive: false,
      arroganceEnergyPenalty: false,
      arroganceBonusQueue: [],
      cardsPlayedThisTurn: 0,
      crimsonPactActive: false,
      crimsonPactLifestealReady: false,
      skipNextEnemyAction: false,
      epicSkillUsedThisBattle: {},
      buffs: [],
      epicCardStatus: { nextCardDouble: false },
      epicRegistry: createEpicRegistry([]),
      epicCards: [],
      epicSlots: [],
      epicSkillsSeenThisBattle: [],
      epicPoolDepletedThisBattle: false,
      initialEpicOptions: [],
      initialEpicSelected: false,
      epicPurchasedThisRun: false,
      carryShieldIntoNextBattle: false,
      turn: 1,
      totalTurns: 1,
      hand: [],
      deck: Game.deckSystem.createInitialDeck(),
      discardPile: [],
      usedPile: [],
      usedCards: [],
      battleState: "idle",
      currentNodeType: "battle",
      shopOpen: false,
      forcedDeckManagement: false,
      pendingBattleType: null,
      battleCheckpoint: null,
      shopType: "normal",
      shopOffers: [],
      shopSellSelection: null,
      pharmacyOffers: [],
      arcaneMode: null,
      arcaneSelection: [],
      arcaneUsed: false,
      pendingBossReward: null,
      energySurgeObtained: false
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
    ui.deckOverloadPanel.hidden = true;
    ui.openGlobalShop.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.battleScreen.hidden = true;
    ui.gameRoot.hidden = true;
    ui.initialEpicScreen.hidden = true;
    ui.startScreen.hidden = false;
    ui.handArea.hidden = false;
    ui.endTurn.hidden = false;
    ui.rewardOptions.innerHTML = "";
    ui.mapOptions.innerHTML = "";
    ui.initialEpicOptions.innerHTML = "";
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

  Game.reviveCost = function () {
    return Math.ceil((Game.state.gold || 0) / 2);
  };

  Game.reviveGame = function () {
    const state = Game.state;
    const ui = Game.ui;
    if (state.battleState !== "gameover") return;

    const cost = Game.reviveCost();
    state.gold = Math.max(0, (state.gold || 0) - cost);
    state.playerHp = state.maxPlayerHp;
    state.playerShield = Math.max(0, state.playerShield || 0);
    state.energy = state.maxEnergy;
    state.turnEnergyLimit = state.maxEnergy;
    state.godPower = state.godPowerMax;
    state.shuffleCount = 0;
    state.shuffleTriggeredThisTurn = false;
    state.pressureLevel = 0;
    state.pressureTurnDamage = 0;
    state.pressureEnergyPenaltyApplied = false;
    state.statusEffects = Game.combatEngine?.StatusLayer?.createEmpty ? Game.combatEngine.StatusLayer.createEmpty() : {
      bleed: { stack: 0, duration: 0, stacks: [] },
      poison: { stack: 0, duration: 0, stacks: [] },
      weak: { stack: 0, duration: 0 },
      confuse: { stack: 0, duration: 0 },
      stun: { stack: 0, duration: 0 }
    };
    state.statusTickResult = null;
    state.nextCardEffectMultiplier = 1;
    state.attackCardsDoubleThisTurn = false;
    state.echoFreeCardsThisTurn = false;
    state.pearlBoxNextDraw = false;
    state.springFlowActive = false;
    state.arroganceEnergyPenalty = false;
    state.arroganceBonusQueue = [];
    state.cardsPlayedThisTurn = 0;
    state.crimsonPactActive = false;
    state.crimsonPactLifestealReady = false;
    state.skipNextEnemyAction = false;
    state.epicSkillUsedThisBattle = {};
    state.epicSlots = [];
    state.epicSkillsSeenThisBattle = [];
    state.epicPoolDepletedThisBattle = false;
    state.buffs = [];
    state.epicCardStatus = { nextCardDouble: false };
    state.hand = [];
    state.discardPile = [];
    state.usedPile = [];
    state.usedCards = [];
    state.enemy = null;
    state.enemyHp = 0;
    state.enemyArmor = 0;
    state.enemyIntent = null;
    state.nodeInProgress = false;
    state.pendingBattleType = null;
    state.gameState = "map";
    state.battleState = "map";

    ui.gameoverPanel.hidden = true;
    ui.battleScreen.hidden = true;
    ui.rewardPanel.hidden = true;
    ui.shopPanel.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.handArea.hidden = false;
    ui.endTurn.hidden = false;
    ui.gameRoot.hidden = false;

    Game.renderHand();
    Game.map.show(`复活成功：消耗 ${cost} 金币，生命恢复至 ${state.playerHp}/${state.maxPlayerHp}。请选择下一步路线。`);
    Game.updateDisplay();
  };

  Game.createBattleCheckpoint = function () {
    const state = Game.state;
    const clone = value => JSON.parse(JSON.stringify(value));
    state.battleCheckpoint = {
      mapStages: clone(state.mapStages || []),
      activeMapNodeId: state.activeMapNodeId,
      mapLevel: state.mapLevel,
      nodeInProgress: state.nodeInProgress,
      bossDefeated: state.bossDefeated,
      completedBattles: state.completedBattles,
      battleNumber: state.battleNumber,
      deck: clone(state.deck || []),
      hand: clone(state.hand || []),
      discardPile: clone(state.discardPile || []),
      usedPile: clone(state.usedPile || []),
      epicCards: clone(state.epicCards || []),
      epicRegistry: clone(Game.ensureEpicRegistry()),
      epicPurchasedThisRun: state.epicPurchasedThisRun,
      energySurgeObtained: state.energySurgeObtained,
      gold: state.gold,
      playerHp: state.playerHp,
      maxPlayerHp: state.maxPlayerHp,
      playerShield: state.playerShield,
      godPower: state.godPower,
      godPowerMax: state.godPowerMax,
      maxEnergy: state.maxEnergy,
      energy: state.energy,
      turnEnergyLimit: state.turnEnergyLimit,
      nextTurnEnergyBonus: state.nextTurnEnergyBonus,
      shuffleCount: state.shuffleCount,
      pressureLevel: state.pressureLevel,
      pressureTurnDamage: state.pressureTurnDamage,
      pressureEnergyPenaltyApplied: state.pressureEnergyPenaltyApplied,
      buffs: clone(state.buffs || []),
      statusEffects: clone(state.statusEffects || {}),
      currentNodeType: state.currentNodeType,
      currentNodeTypeBeforeBattle: state.currentNodeType
    };
  };

  Game.rollbackToBattleCheckpoint = function () {
    const state = Game.state;
    const ui = Game.ui;
    const checkpoint = state.battleCheckpoint;
    if (!checkpoint) return false;
    const clone = value => JSON.parse(JSON.stringify(value));

    Object.assign(state, {
      mapStages: clone(checkpoint.mapStages),
      activeMapNodeId: checkpoint.activeMapNodeId,
      mapLevel: checkpoint.mapLevel,
      nodeInProgress: false,
      bossDefeated: checkpoint.bossDefeated,
      completedBattles: checkpoint.completedBattles,
      battleNumber: checkpoint.battleNumber,
      deck: clone(checkpoint.deck),
      hand: clone(checkpoint.hand),
      discardPile: clone(checkpoint.discardPile),
      usedPile: clone(checkpoint.usedPile),
      usedCards: [],
      epicCards: clone(checkpoint.epicCards),
      epicRegistry: clone(checkpoint.epicRegistry),
      epicPurchasedThisRun: checkpoint.epicPurchasedThisRun,
      energySurgeObtained: checkpoint.energySurgeObtained,
      gold: checkpoint.gold,
      playerHp: checkpoint.playerHp,
      maxPlayerHp: checkpoint.maxPlayerHp,
      playerShield: checkpoint.playerShield,
      godPower: checkpoint.godPower,
      godPowerMax: checkpoint.godPowerMax,
      maxEnergy: checkpoint.maxEnergy,
      energy: checkpoint.energy,
      turnEnergyLimit: checkpoint.turnEnergyLimit,
      nextTurnEnergyBonus: checkpoint.nextTurnEnergyBonus,
      shuffleCount: checkpoint.shuffleCount,
      shuffleTriggeredThisTurn: false,
      pressureLevel: checkpoint.pressureLevel,
      pressureTurnDamage: checkpoint.pressureTurnDamage,
      pressureEnergyPenaltyApplied: checkpoint.pressureEnergyPenaltyApplied,
      buffs: clone(checkpoint.buffs),
      statusEffects: clone(checkpoint.statusEffects),
      statusTickResult: null,
      nextCardEffectMultiplier: 1,
      attackCardsDoubleThisTurn: false,
      echoFreeCardsThisTurn: false,
      pearlBoxNextDraw: false,
      pearlBoxLastAttackDrawn: 0,
      pearlBoxGodPowerRestored: 0,
      springFlowActive: false,
      arroganceEnergyPenalty: false,
      arroganceBonusQueue: [],
      cardsPlayedThisTurn: 0,
      crimsonPactActive: false,
      crimsonPactLifestealReady: false,
      skipNextEnemyAction: false,
      epicSkillUsedThisBattle: {},
      epicSlots: [],
      epicSkillsSeenThisBattle: [],
      epicPoolDepletedThisBattle: false,
      enemy: null,
      enemyHp: 0,
      enemyArmor: 0,
      enemyIntent: null,
      battleState: "map",
      gameState: "map",
      currentNodeType: checkpoint.currentNodeTypeBeforeBattle || "battle",
      pendingBattleType: null,
      shopOpen: false,
      forcedDeckManagement: false,
      battleCheckpoint: null
    });

    ui.gameoverPanel.hidden = true;
    ui.battleScreen.hidden = true;
    ui.rewardPanel.hidden = true;
    ui.shopPanel.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.mapPanel.hidden = false;
    ui.gameRoot.hidden = false;
    ui.handArea.hidden = false;
    ui.endTurn.hidden = false;
    if (ui.mapMessage) ui.mapMessage.textContent = "战斗失败：已回滚到进入战斗前的检查点。请选择是否重新挑战该路线。";

    Game.deckSystem.consolidateDeck();
    Game.renderHand();
    Game.map.render();
    Game.updateDisplay();
    return true;
  };

  Game.startGame = function () {
    const state = Game.state;
    if (state.gameState !== "start") return;

    if (!state.initialEpicSelected && (state.epicCards || []).length === 0) {
      Game.renderInitialEpicSelection();
      return;
    }

    Game.enterMapAfterInitialEpicSelection("迷雾散开，选择你的第一条路线。");
  };

  Game.ui.endTurn.addEventListener("click", Game.battle.endTurn);
  Game.ui.continueBattle.addEventListener("click", Game.battle.returnToMap);
  Game.ui.leaveShop.addEventListener("click", Game.shop.leave);
  Game.ui.openGlobalShop.addEventListener("click", () => Game.shop.open());
  Game.ui.confirmSell.addEventListener("click", Game.shop.confirmSell);
  Game.ui.cancelSell.addEventListener("click", Game.shop.cancelSell);
  Game.ui.manageOverloadedDeck.addEventListener("click", () => Game.shop.open("management", { forced: true }));
  Game.ui.leavePharmacy.addEventListener("click", Game.pharmacy.leave);
  Game.ui.arcaneUpgrade.addEventListener("click", Game.arcane.showUpgradeMode);
  Game.ui.arcaneReforge.addEventListener("click", Game.arcane.showReforgeMode);
  Game.ui.leaveArcane.addEventListener("click", Game.arcane.leave);
  Game.ui.restartGame.addEventListener("click", restartGame);
  Game.ui.reviveGame?.addEventListener("click", Game.reviveGame);
  Game.ui.claimBossReward.addEventListener("click", Game.battle.claimBossReward);
  Game.ui.startGame.addEventListener("click", Game.startGame);
  Game.ui.continueChapter.addEventListener("click", Game.continueChapter);
  Game.ui.openMapOverlay.addEventListener("click", Game.openMapOverlay);
  Game.ui.closeMapOverlay.addEventListener("click", Game.closeMapOverlay);
  Game.ui.openHelp.addEventListener("click", Game.openHelpPanel);
  Game.ui.closeHelp.addEventListener("click", Game.closeHelpPanel);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !Game.ui.helpPanel.hidden) Game.closeHelpPanel();
    if (event.key === "Escape" && Game.state.shopOpen) Game.shop.leave();
    if (event.key === "Escape" && Game.state.mapOverlayOpen) Game.closeMapOverlay();
  });

  if (!Game.loadChapterProgress()) restartGame(false);
})();
