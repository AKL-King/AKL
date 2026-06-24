(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  const listeners = {};

  function on(eventName, handler) {
    listeners[eventName] = listeners[eventName] || [];
    listeners[eventName].push(handler);
  }

  function emit(eventName, payload = {}) {
    (listeners[eventName] || []).forEach(handler => handler(payload));
  }

  const EnemyLayer = {
    chapterOneEnemies: {
      fate_guard: {
        id: "fate_guard",
        name: "命运守卫",
        role: "normal",
        baseHp: 30,
        baseDamage: 5,
        critChance: 0.3,
        critDamage: 10,
        abilities: ["criticalStrike"]
      },
      fate_wizard: {
        id: "fate_wizard",
        name: "命运巫师",
        role: "elite",
        baseHp: 35,
        baseDamage: 6,
        statusChance: 1 / 3,
        statusChanceGrowth: 0.015,
        abilities: ["applyPoison", "poisonHeal"]
      },
      fate_warrior: {
        id: "fate_warrior",
        name: "命运战士",
        role: "elite",
        baseHp: 50,
        baseDamage: 6,
        statusChance: 1 / 3,
        statusChanceGrowth: 0.015,
        abilities: ["applyBleed", "gainArmorEachTurn"]
      },
      wolf_fang_guard: {
        id: "wolf_fang_guard",
        name: "狼牙护卫",
        role: "elite",
        baseHp: 40,
        baseDamage: 3,
        abilities: ["applyWeakConfuse", "thorns"]
      },
      skeleton_king: {
        id: "skeleton_king",
        name: "骷髅王",
        role: "boss",
        baseHp: 80,
        baseDamageMin: 5,
        baseDamageMax: 9,
        statusChance: 1 / 3,
        abilities: ["weightedStatusAI"]
      }
    },

    floorStep() {
      const state = StateLayer.state;
      return Math.max(0, (state.mapLevel || state.battleNumber || 1) - 2);
    },

    choose(type) {
      const state = StateLayer.state;
      if (type === "boss") return this.chapterOneEnemies.skeleton_king;
      if (type !== "elite") return this.chapterOneEnemies.fate_guard;

      const elites = [
        this.chapterOneEnemies.fate_wizard,
        this.chapterOneEnemies.fate_warrior,
        this.chapterOneEnemies.wolf_fang_guard
      ];
      return elites[(state.completedBattles + this.floorStep()) % elites.length];
    },

    runIndex() {
      const state = StateLayer.state;
      return Math.max(1, Number(state.runIndex || state.chapter || 1));
    },

    runHpMultiplier(role) {
      const runIndex = this.runIndex();
      if (role === "boss") return 1 + 0.3 * runIndex;
      if (role === "elite") return 1 + 0.15 * runIndex;
      return 1 + 0.1 * runIndex;
    },

    runDamageBonus(role) {
      const runIndex = this.runIndex();
      if (role === "boss") return runIndex * 2;
      if (role === "elite") return Math.floor(runIndex * 1.2);
      return runIndex;
    },

    create(type) {
      const template = this.choose(type);
      if (!template) return null;

      const step = this.floorStep();
      const mapHpMultiplier = template.role === "boss" ? 1 : 1 + step * 0.1;
      const hpMultiplier = mapHpMultiplier * this.runHpMultiplier(template.role);
      const mapDamageBonus = template.role === "boss" ? 0 : Math.floor(step / 2);
      const damageBonus = mapDamageBonus + this.runDamageBonus(template.role);
      const enemy = {
        ...template,
        floorStep: step,
        runIndex: this.runIndex(),
        maxHp: Math.round(template.baseHp * hpMultiplier),
        hp: Math.round(template.baseHp * hpMultiplier),
        damage: template.baseDamage ? template.baseDamage + damageBonus : undefined,
        damageMin: template.baseDamageMin ? template.baseDamageMin + damageBonus : undefined,
        damageMax: template.baseDamageMax ? template.baseDamageMax + damageBonus : undefined,
        statusChance: Math.min(0.65, (template.statusChance || 0) + step * (template.statusChanceGrowth || 0))
      };

      if (template.critDamage) enemy.critDamage = template.critDamage + damageBonus;
      return enemy;
    },

    applyToState(type) {
      const state = StateLayer.state;
      const enemy = this.create(type);
      if (!enemy) return null;

      state.enemy = enemy;
      state.enemyName = enemy.name;
      state.enemyMaxHp = enemy.maxHp;
      state.enemyHp = enemy.hp;
      return enemy;
    },

    hasAbility(ability) {
      const enemy = StateLayer.state.enemy;
      return Array.isArray(enemy?.abilities) && enemy.abilities.includes(ability);
    },

    rollStatusChance() {
      const enemy = StateLayer.state.enemy;
      return Math.random() < (enemy?.statusChance || 0);
    },

    syncHp() {
      const state = StateLayer.state;
      if (state.enemy) state.enemy.hp = state.enemyHp;
    },

    scaledIntentDamage(baseDamage) {
      return Math.ceil(baseDamage * TempoLayer.enemyDamageMultiplier());
    },

    chooseWeightedStatus() {
      const state = StateLayer.state;
      const weights = { bleed: 1, poison: 1, weak: 0, stun: 0 };
      const playerHpRate = state.maxPlayerHp > 0 ? state.playerHp / state.maxPlayerHp : 1;
      const bossHpRate = state.enemyMaxHp > 0 ? state.enemyHp / state.enemyMaxHp : 1;

      if (state.playerShield > 0) weights.poison += 4;
      if (playerHpRate < 0.3) weights.bleed += 4;
      if (bossHpRate < 0.4) {
        weights.weak += 3;
        weights.stun += 3;
      }

      const entries = Object.entries(weights).filter(([, weight]) => weight > 0);
      const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
      let roll = Math.random() * total;
      for (const [type, weight] of entries) {
        roll -= weight;
        if (roll <= 0) return type;
      }
      return "bleed";
    },

    bossStatusLabel(type) {
      return {
        bleed: "流血",
        poison: "中毒",
        weak: "虚弱",
        stun: "眩晕"
      }[type] || type;
    },

    buildSkeletonKingIntent(enemy) {
      const minDamage = enemy.damageMin || 5;
      const maxDamage = enemy.damageMax || 9;
      const rawDamage = Math.floor(Math.random() * (maxDamage - minDamage + 1)) + minDamage;
      const damage = this.scaledIntentDamage(rawDamage);
      const statusPreview = this.chooseWeightedStatus();
      return {
        type: "attack",
        damage,
        statuses: [{
          type: statusPreview,
          label: `33%${this.bossStatusLabel(statusPreview)}`,
          chance: enemy.statusChance || 1 / 3,
          weighted: true
        }],
        text: `Intent：${damage}伤害 + 33%${this.bossStatusLabel(statusPreview)}`,
        reason: "skeletonKingWeightedAI",
        enemyName: enemy.name
      };
    },

    buildAttackIntent(enemy, options = {}) {
      const state = StateLayer.state;
      const damageBonus = options.damageBonus || 0;
      const damage = this.scaledIntentDamage((enemy?.damage || 5) + damageBonus);
      const statuses = options.statuses || [];
      const critChance = enemy?.critChance || 0;
      const critDamage = enemy?.critDamage ? this.scaledIntentDamage(enemy.critDamage + damageBonus) : null;
      const parts = [`${damage}伤害`];
      if (critChance > 0 && critDamage) parts.push(`${Math.round(critChance * 100)}%暴击${critDamage}伤害`);
      statuses.forEach(status => parts.push(status.label));
      if (options.armorGain) parts.push(`自身+${options.armorGain}护甲`);
      return {
        type: "attack",
        damage,
        critChance,
        critDamage,
        statuses,
        armorGain: options.armorGain || 0,
        text: `Intent：${parts.join(" + ")}`,
        reason: options.reason || "attack",
        enemyName: enemy?.name || state.enemyName
      };
    },

    buildDefendIntent(enemy) {
      const armor = 3 + Math.floor(this.floorStep() / 2);
      return {
        type: "defend",
        armor,
        text: `Intent：防御，自身+${armor}护甲`,
        reason: "lowHp",
        enemyName: enemy?.name || StateLayer.state.enemyName
      };
    },

    buildStatusIntent(enemy) {
      if (this.hasAbility("applyPoison")) {
        return this.buildAttackIntent(enemy, {
          statuses: [{ type: "poison", label: "中毒", guaranteed: true }],
          reason: "playerArmor"
        });
      }
      if (this.hasAbility("applyBleed")) {
        return this.buildAttackIntent(enemy, {
          statuses: [{ type: "bleed", label: "流血", guaranteed: true }],
          armorGain: 1,
          reason: "playerArmor"
        });
      }
      if (this.hasAbility("applyWeakConfuse")) {
        return this.buildAttackIntent(enemy, {
          statuses: [
            { type: "weak", label: "虚弱", guaranteed: true },
            { type: "confuse", label: "困惑", guaranteed: true }
          ],
          reason: "playerArmor"
        });
      }
      return this.buildAttackIntent(enemy);
    },

    generateIntent() {
      const state = StateLayer.state;
      const enemy = state.enemy;
      if (!enemy) {
        state.enemyIntent = {
          type: "attack",
          damage: this.scaledIntentDamage(state.currentNodeType === "boss" ? 12 : 6),
          statuses: [],
          text: state.currentNodeType === "boss" ? "Intent：强力攻击" : "Intent：攻击"
        };
        emit("onEnemyIntent", { intent: state.enemyIntent, enemy });
        return state.enemyIntent;
      }

      if (enemy.id === "skeleton_king") {
        const intent = this.buildSkeletonKingIntent(enemy);
        state.enemyIntent = intent;
        emit("onEnemyIntent", { intent, enemy });
        return intent;
      }

      const hpRate = state.enemyMaxHp > 0 ? state.enemyHp / state.enemyMaxHp : 1;
      const playerLow = state.playerHp / state.maxPlayerHp <= 0.35;
      const playerArmored = state.playerShield > 0;
      let intent;

      if (hpRate <= 0.35) {
        intent = this.buildDefendIntent(enemy);
      } else if (playerArmored && (this.hasAbility("applyPoison") || this.hasAbility("applyBleed") || this.hasAbility("applyWeakConfuse"))) {
        intent = this.buildStatusIntent(enemy);
      } else if (playerLow) {
        intent = this.buildAttackIntent(enemy, { damageBonus: 2, reason: "playerLowHp" });
      } else if (this.hasAbility("applyPoison")) {
        intent = this.buildAttackIntent(enemy, {
          statuses: [{ type: "poison", label: `${Math.round((enemy.statusChance || 0) * 100)}%中毒`, chance: enemy.statusChance }]
        });
      } else if (this.hasAbility("applyBleed")) {
        intent = this.buildAttackIntent(enemy, {
          statuses: [{ type: "bleed", label: `${Math.round((enemy.statusChance || 0) * 100)}%流血`, chance: enemy.statusChance }],
          armorGain: 1
        });
      } else if (this.hasAbility("applyWeakConfuse")) {
        intent = this.buildAttackIntent(enemy, {
          statuses: [
            { type: "weak", label: "虚弱", guaranteed: true },
            { type: "confuse", label: "困惑", guaranteed: true }
          ]
        });
      } else {
        intent = this.buildAttackIntent(enemy);
      }

      state.enemyIntent = intent;
      emit("onEnemyIntent", { intent, enemy });
      return intent;
    }
  };

  const StateLayer = {
    get state() {
      return Game.state;
    },

    resetBattle(type) {
      const state = this.state;
      Game.deckSystem.consolidateDeck();
      Game.deckSystem.markCardsUnused(state.deck);

      state.currentNodeType = type;
      state.gameState = type === "boss" ? "boss" : "battle";
      state.totalTurns += 1;
      state.battleNumber = state.completedBattles + 1;

      const scaledEnemy = EnemyLayer.applyToState(type);
      if (!scaledEnemy) {
        const normalEnemyHp = 30 + state.completedBattles * 10;
        state.enemy = null;
        state.enemyName = type === "boss" ? "命运君王" : "敌人";
        state.enemyMaxHp = normalEnemyHp;
        if (type === "elite") state.enemyMaxHp += 20;
        if (type === "boss") state.enemyMaxHp = normalEnemyHp * (Math.floor(Math.random() * 3) + 3);
        state.enemyHp = state.enemyMaxHp;
      }
      if (state.carryShieldIntoNextBattle) {
        state.carryShieldIntoNextBattle = false;
      } else {
        state.playerShield = 0;
      }

      state.turn = 1;
      state.energy = state.maxEnergy;
      state.turnEnergyLimit = state.maxEnergy;
      if (Game.GodPowerSystem) {
        Game.GodPowerSystem.resetBattle();
      } else {
        state.godPower = state.godPowerMax;
      }
      state.shuffleCount = 0;
      state.shuffleTriggeredThisTurn = false;
      state.pressureLevel = 1;
      state.pressureTurnDamage = 0;
      state.statusEffects = StatusLayer.createEmpty();
      state.statusTickResult = null;
      state.attackCardsDoubleThisTurn = false;
      state.crimsonPactActive = false;
      state.skipNextEnemyAction = false;
      state.epicSkillUsedThisBattle = {};
      state.nextCardEffectMultiplier = 1;
      state.hand = [];
      state.discardPile = [];
      state.usedPile = [];
      state.usedCards = state.usedPile;
      state.epicCardStatus = { nextCardDouble: state.nextCardEffectMultiplier === 2 };
      state.battleState = "playing";
    }
  };

  const TempoLayer = {
    pressure() {
      const state = StateLayer.state;
      return Math.max(1, 1 + Math.floor((Math.max(1, state.turn) - 1) / 3) + (state.shuffleCount || 0));
    },

    update() {
      const state = StateLayer.state;
      state.pressureLevel = this.pressure();
      return state.pressureLevel;
    },

    enemyDamageMultiplier() {
      const pressure = this.update();
      if (pressure === 2) return 1.05;
      if (pressure >= 3) return 1.1;
      return 1;
    },

    turnDamage() {
      const pressure = this.update();
      return pressure >= 4 ? (pressure - 3) * 3 : 0;
    }
  };

  const StatusLayer = {
    createEmpty() {
      return {
        bleed: { stack: 0, duration: 0, stacks: [] },
        poison: { stack: 0, duration: 0, stacks: [] },
        weak: { stack: 0, duration: 0 },
        confuse: { stack: 0, duration: 0 },
        stun: { stack: 0, duration: 0 }
      };
    },

    ensure() {
      const state = StateLayer.state;
      state.statusEffects = state.statusEffects || this.createEmpty();
      ["bleed", "poison"].forEach(type => {
        const effect = state.statusEffects[type] || { stack: 0, duration: 0, stacks: [] };
        effect.stacks = Array.isArray(effect.stacks) ? effect.stacks : [];
        effect.stack = effect.stacks.length;
        effect.duration = effect.stacks.length > 0 ? Math.max(...effect.stacks.map(stack => stack.duration)) : 0;
        state.statusEffects[type] = effect;
      });
      ["weak", "confuse", "stun"].forEach(type => {
        const effect = state.statusEffects[type] || { stack: 0, duration: 0 };
        effect.stack = effect.duration > 0 ? 1 : 0;
        state.statusEffects[type] = effect;
      });
      return state.statusEffects;
    },

    syncStack(type) {
      const effects = this.ensure();
      const effect = effects[type];
      if (Array.isArray(effect.stacks)) {
        effect.stack = effect.stacks.length;
        effect.duration = effect.stacks.length > 0 ? Math.max(...effect.stacks.map(stack => stack.duration)) : 0;
      } else {
        effect.stack = effect.duration > 0 ? 1 : 0;
      }
    },

    apply(type, amount = 1) {
      const effects = this.ensure();
      const count = Math.max(1, amount);

      if (type === "bleed") {
        const effect = effects.bleed;
        while (effect.stacks.length < 5 && effect.stacks.length < count + effect.stack) {
          effect.stacks.push({ duration: 3 });
        }
        this.syncStack("bleed");
        emit("onStatusApply", { type, effect });
        return effect;
      }

      if (type === "poison") {
        const effect = effects.poison;
        while (effect.stacks.length < 3 && effect.stacks.length < count + effect.stack) {
          effect.stacks.push({ duration: 2 });
        }
        this.syncStack("poison");
        emit("onStatusApply", { type, effect });
        return effect;
      }

      if (type === "weak") {
        effects.weak.stack = 1;
        effects.weak.duration = 2;
        emit("onStatusApply", { type, effect: effects.weak });
        return effects.weak;
      }

      if (type === "confuse") {
        effects.confuse.stack = 1;
        effects.confuse.duration = 1;
        emit("onStatusApply", { type, effect: effects.confuse });
        return effects.confuse;
      }

      if (type === "stun") {
        effects.stun.stack = 1;
        effects.stun.duration = 1;
        emit("onStatusApply", { type, effect: effects.stun });
        return effects.stun;
      }

      return null;
    },

    tickBleed() {
      const effect = this.ensure().bleed;
      if (effect.stacks.length === 0) return 0;
      const damage = effect.stacks.length;
      effect.stacks.forEach(stack => { stack.duration -= 1; });
      effect.stacks = effect.stacks.filter(stack => stack.duration > 0);
      this.syncStack("bleed");
      emit("onStatusTick", { type: "bleed", damage, effect });
      return damage;
    },

    tickPoison() {
      const state = StateLayer.state;
      const effect = this.ensure().poison;
      if (effect.stacks.length === 0) return { stackDamage: 0, shieldLoss: 0, hpDamage: 0 };

      const stackDamage = effect.stacks.length;
      let shieldLoss = 0;
      let hpDamage = 0;
      effect.stacks.forEach(() => {
        if (state.playerShield >= 2) {
          state.playerShield -= 2;
          shieldLoss += 2;
        } else {
          shieldLoss += state.playerShield;
          state.playerShield = 0;
          hpDamage += 1;
        }
      });

      effect.stacks.forEach(stack => { stack.duration -= 1; });
      effect.stacks = effect.stacks.filter(stack => stack.duration > 0);
      this.syncStack("poison");

      const result = { stackDamage, shieldLoss, hpDamage };
      emit("onStatusTick", { type: "poison", result, effect });
      return result;
    },

    tickEndDurations() {
      const effects = this.ensure();
      ["weak", "confuse", "stun"].forEach(type => {
        const effect = effects[type];
        if (effect.duration > 0) effect.duration -= 1;
        effect.stack = effect.duration > 0 ? 1 : 0;
      });
      emit("onStatusDurationUpdate", { effects });
    },

    has(type) {
      const effect = this.ensure()[type];
      return effect && effect.stack > 0 && effect.duration > 0;
    }
  };

  const RuleLayer = {
    currentEnergyLimit() {
      const state = StateLayer.state;
      const shufflePenalty = state.shuffleCount >= 1 ? 1 : 0;
      return Math.max(1, state.maxEnergy - shufflePenalty) + state.nextTurnEnergyBonus;
    },

    canPlay(card) {
      const state = StateLayer.state;
      return Boolean(card)
        && state.battleState === "playing"
        && state.playerHp > 0
        && state.energy >= card.cost
        && card.combatState !== "exhausted";
    },

    selfDamageOnPlay() {
      const state = StateLayer.state;
      return (state.shuffleCount || 0) * 5;
    },

    applyPlayerDamage(amount, options = {}) {
      const state = StateLayer.state;
      const actualDamage = Math.min(state.playerHp, Math.max(0, amount));
      state.playerHp = Math.max(0, state.playerHp - amount);
      if (actualDamage > 0) {
        if (options.statusType && Game.triggerStatusDamage) {
          Game.triggerStatusDamage(options.statusType, actualDamage);
        } else {
          Game.triggerPlayerDamage(actualDamage);
        }
      }
      if (state.playerHp <= 0) emit("playerDefeated");
      return actualDamage;
    },

    applyCardEffect(card) {
      const state = StateLayer.state;
      let effectMultiplier = 1;
      let visualEffectValue = 0;

      if (card.type === "amplify") {
        state.nextCardEffectMultiplier = 2;
        state.epicCardStatus = { ...(state.epicCardStatus || {}), nextCardDouble: true };
        if (!state.buffs.includes("double-next-card")) state.buffs.push("double-next-card");
        return { effectMultiplier, visualEffectValue, amplified: true };
      }

      effectMultiplier = state.nextCardEffectMultiplier;
      state.nextCardEffectMultiplier = 1;
      state.epicCardStatus = { ...(state.epicCardStatus || {}), nextCardDouble: false };
      state.buffs = state.buffs.filter(buff => buff !== "double-next-card");
      const hasCrimsonPact = state.crimsonPactActive && StatusLayer.has("bleed");
      if (state.crimsonPactActive && !hasCrimsonPact) state.crimsonPactActive = false;
      let rawValue = card.value * effectMultiplier;
      if (card.type === "attack" && state.attackCardsDoubleThisTurn) rawValue *= 2;
      if (hasCrimsonPact && (card.type === "attack" || card.type === "heal")) rawValue += 3;
      const adjustedValue = card.type === "attack" && StatusLayer.has("weak")
        ? Math.max(0, rawValue - 2)
        : rawValue;
      let finalValue = adjustedValue;
      let enemyArmorBlocked = 0;
      if (card.type === "attack" && state.enemyArmor > 0) {
        enemyArmorBlocked = Math.min(state.enemyArmor, finalValue);
        state.enemyArmor -= enemyArmorBlocked;
        finalValue -= enemyArmorBlocked;
      }
      visualEffectValue = Game.applyCardEffect(card.type, finalValue);
      EnemyLayer.syncHp();
      state.lastEnemyArmorBlocked = enemyArmorBlocked;
      if (card.type === "attack" && visualEffectValue > 0 && EnemyLayer.hasAbility("thorns")) {
        const thornDamage = RuleLayer.applyPlayerDamage(1);
        state.lastThornDamage = thornDamage;
        emit("onEnemyThorns", { damage: thornDamage, enemy: state.enemy });
      } else {
        state.lastThornDamage = 0;
      }
      return { effectMultiplier, visualEffectValue, amplified: false };
    },

    exhaustCard(card) {
      const state = StateLayer.state;
      card.combatState = "used";
      emit("onCardExhaust", { card, state: "used" });
      card.combatState = "exhausted";
      state.usedPile.push(card);
      state.usedCards = state.usedPile;
      emit("onCardExhaust", { card, state: "exhausted" });
    },

    handleDeckEmpty() {
      const state = StateLayer.state;
      if (state.deck.length > 0) return false;
      emit("onDeckEmpty", { state });

      if (state.discardPile.length > 0) {
        state.deck = state.discardPile;
        state.discardPile = [];
        Game.deckSystem.shuffle(state.deck);
        return false;
      }

      if (state.hand.length === 0 && state.usedPile.length > 0) {
        state.deck = Game.deckSystem.markCardsUnused(state.usedPile);
        state.usedPile = [];
        state.usedCards = state.usedPile;
        state.shuffleCount += 1;
        state.shuffleTriggeredThisTurn = true;
        if (state.shuffleCount === 1) {
          state.turnEnergyLimit = Math.max(1, state.turnEnergyLimit - 1);
          state.energy = Math.min(state.energy, state.turnEnergyLimit);
        }
        Game.deckSystem.shuffle(state.deck);
        emit("onShuffle", { shuffleCount: state.shuffleCount, state });
        return true;
      }

      return false;
    }
  };

  function drawCards(amount = 3) {
    const state = StateLayer.state;
    for (let i = 0; i < amount; i++) {
      RuleLayer.handleDeckEmpty();
      if (state.deck.length === 0) break;
      const card = state.deck.pop();
      card.combatState = "unused";
      state.hand.push(card);
    }
  }

  function startTurn() {
    const state = StateLayer.state;
    if (state.battleState === "gameover") return null;

    state.shuffleTriggeredThisTurn = false;
    state.statusTickResult = { bleedDamage: 0, poison: null };
    const bleedDamage = StatusLayer.tickBleed();
    if (bleedDamage > 0) {
      state.statusTickResult.bleedDamage = RuleLayer.applyPlayerDamage(bleedDamage, { statusType: "bleed" });
    }
    if (state.crimsonPactActive && !StatusLayer.has("bleed")) {
      state.crimsonPactActive = false;
      state.buffs = state.buffs.filter(buff => buff !== "crimson-pact");
    }
    if (state.battleState === "gameover") return { bleedDamage, defeated: true };

    state.turnEnergyLimit = RuleLayer.currentEnergyLimit();
    state.energy = state.turnEnergyLimit;
    state.nextTurnEnergyBonus = 0;
    if (StatusLayer.has("confuse")) {
      state.turnEnergyLimit = Math.max(0, state.turnEnergyLimit - 1);
      state.energy = Math.min(state.energy, state.turnEnergyLimit);
    }
    if (StatusLayer.has("stun")) {
      state.turnEnergyLimit = 0;
      state.energy = 0;
    }
    drawCards(3);

    const pressureLevel = TempoLayer.update();
    const tempoDamage = TempoLayer.turnDamage();
    state.pressureTurnDamage = 0;
    if (tempoDamage > 0) {
      state.pressureTurnDamage = RuleLayer.applyPlayerDamage(tempoDamage);
    }

    EnemyLayer.generateIntent();

    emit("onTurnStart", { pressureLevel, tempoDamage, bleedDamage: state.statusTickResult.bleedDamage, state });
    return { pressureLevel, tempoDamage, bleedDamage: state.statusTickResult.bleedDamage, shuffleTriggered: state.shuffleTriggeredThisTurn };
  }

  function playCard(index) {
    const state = StateLayer.state;
    if (state.mapOverlayOpen || state.battleState === "gameover") return { ok: false };

    const card = state.hand[index];
    if (!RuleLayer.canPlay(card)) {
      return { ok: false, reason: card && state.energy < card.cost ? "energy" : "invalid", card };
    }

    emit("onCardPlay", { card, index, state });
    state.lastThornDamage = 0;
    state.lastEnemyArmorBlocked = 0;
    state.energy -= card.cost;

    const effect = RuleLayer.applyCardEffect(card);
    const [playedCard] = state.hand.splice(index, 1);
    RuleLayer.exhaustCard(playedCard);

    const selfDamage = RuleLayer.selfDamageOnPlay();
    const actualSelfDamage = selfDamage > 0 ? RuleLayer.applyPlayerDamage(selfDamage) : 0;

    if (state.battleState !== "gameover" && state.enemyHp <= 0) emit("enemyDefeated");
    TempoLayer.update();

    return {
      ok: true,
      card,
      effectMultiplier: effect.effectMultiplier,
      visualEffectValue: effect.visualEffectValue,
      amplified: effect.amplified,
      selfDamage: actualSelfDamage,
      thornDamage: state.lastThornDamage || 0,
      enemyArmorBlocked: state.lastEnemyArmorBlocked || 0
    };
  }

  function useEpicCard(index) {
    const state = StateLayer.state;
    if (state.mapOverlayOpen || state.battleState !== "playing" || state.playerHp <= 0) {
      return { ok: false, reason: "state" };
    }

    const card = state.epicCards?.[index];
    if (!card) return { ok: false, reason: "empty-slot" };

    const godCost = Number.isFinite(card.godCost) ? card.godCost : 1;
    const canUseGodPower = Game.GodPowerSystem
      ? Game.GodPowerSystem.canUse(godCost)
      : state.godPower >= godCost;
    if (!canUseGodPower) return { ok: false, reason: "god-power", card };
    if ((card.id || card.type) === "supreme_mana" && state.epicSkillUsedThisBattle?.supreme_mana) {
      return { ok: false, reason: "battle-limit", card };
    }

    if (Game.GodPowerSystem) {
      Game.GodPowerSystem.use(godCost);
    } else {
      state.godPower -= godCost;
    }
    const skillId = card.id || (card.type === "amplify" ? "echo" : card.type);

    if (skillId === "echo" || card.type === "amplify") {
      state.nextCardEffectMultiplier = 2;
      state.epicCardStatus = { ...(state.epicCardStatus || {}), nextCardDouble: true };
      if (!state.buffs.includes("double-next-card")) state.buffs.push("double-next-card");
    }

    if (skillId === "dimensional_blade") {
      state.attackCardsDoubleThisTurn = true;
      if (!state.buffs.includes("dimensional-blade")) state.buffs.push("dimensional-blade");
    }

    if (skillId === "fate_barrier") {
      const oldShield = state.playerShield;
      state.playerShield *= 2;
      const poison = StatusLayer.ensure().poison;
      poison.stacks = [];
      StatusLayer.syncStack("poison");
      if (state.playerShield > oldShield) Game.triggerCardEffect("block", state.playerShield - oldShield);
    }

    if (skillId === "crimson_pact") {
      StatusLayer.apply("bleed", 1);
      state.crimsonPactActive = true;
      if (!state.buffs.includes("crimson-pact")) state.buffs.push("crimson-pact");
    }

    if (skillId === "supreme_mana") {
      state.skipNextEnemyAction = true;
      state.epicSkillUsedThisBattle = { ...(state.epicSkillUsedThisBattle || {}), supreme_mana: true };
    }

    emit("onEpicCardUse", { card, index, skillId, godCost, state });
    return { ok: true, card, skillId, godCost };
  }

  function discardHand() {
    const state = StateLayer.state;
    state.discardPile.push(...state.hand);
    state.hand = [];
  }

  function enemyAttack() {
    const state = StateLayer.state;
    if (state.mapOverlayOpen || state.battleState === "gameover") return null;

    const enemy = state.enemy;
    const intent = state.enemyIntent || EnemyLayer.generateIntent();
    if (intent.type === "defend") {
      state.enemyArmor = (state.enemyArmor || 0) + intent.armor;
      emit("onEnemyDefend", { intent, armor: state.enemyArmor, enemy });
      return { enemyDamage: 0, blockedDamage: 0, hpDamage: 0, critical: false, appliedStatuses: [], defended: true, armorGain: intent.armor, enemyName: enemy?.name || state.enemyName };
    }

    let baseEnemyDamage = intent.damage || (enemy
      ? enemy.damage
      : state.currentNodeType === "boss"
        ? Math.floor(Math.random() * 8) + 8
        : Math.floor(Math.random() * 6) + 5);
    let critical = false;

    if (intent.critChance && Math.random() < intent.critChance) {
      baseEnemyDamage = intent.critDamage || baseEnemyDamage * 2;
      critical = true;
    }

    const enemyDamage = baseEnemyDamage;
    const blockedDamage = Math.min(state.playerShield, enemyDamage);
    const hpDamage = enemyDamage - blockedDamage;

    state.playerShield = 0;
    const actualHpDamage = RuleLayer.applyPlayerDamage(hpDamage);
    const appliedStatuses = [];

    (intent.statuses || []).forEach(status => {
      const shouldApply = status.guaranteed || Math.random() < (status.chance || 0);
      if (!shouldApply) return;
      const statusType = status.weighted ? EnemyLayer.chooseWeightedStatus() : status.type;
      StatusLayer.apply(statusType, 1);
      appliedStatuses.push(statusType);
    });

    if (intent.armorGain) {
      state.enemyArmor = (state.enemyArmor || 0) + intent.armorGain;
    }

    emit("onEnemyAttack", { baseEnemyDamage, enemyDamage, blockedDamage, hpDamage: actualHpDamage, critical, appliedStatuses, intent, enemy, state });
    return { enemyDamage, blockedDamage, hpDamage: actualHpDamage, critical, appliedStatuses, armorGain: intent.armorGain || 0, enemyName: enemy?.name || state.enemyName };
  }

  function endTurn() {
    const state = StateLayer.state;
    if (state.mapOverlayOpen || state.battleState === "gameover") return null;
    if (state.playerHp <= 0 || state.battleState !== "playing") return null;

    const poisonResult = StatusLayer.tickPoison();
    state.statusTickResult = { ...(state.statusTickResult || {}), poison: poisonResult };
    if (poisonResult.hpDamage > 0) RuleLayer.applyPlayerDamage(poisonResult.hpDamage, { statusType: "poison" });
    if ((poisonResult.shieldLoss > 0 || poisonResult.hpDamage > 0) && EnemyLayer.hasAbility("poisonHeal")) {
      state.enemyHp = Math.min(state.enemyMaxHp, state.enemyHp + 3);
      EnemyLayer.syncHp();
      poisonResult.enemyHeal = 3;
    }
    StatusLayer.tickEndDurations();
    if (state.battleState === "gameover") return { poisonResult };

    discardHand();
    state.attackCardsDoubleThisTurn = false;
    state.buffs = state.buffs.filter(buff => buff !== "dimensional-blade");
    if (state.skipNextEnemyAction) {
      state.skipNextEnemyAction = false;
      state.turn += 1;
      state.totalTurns += 1;
      const turnResult = startTurn();
      return { poisonResult, attackResult: { skipped: true, enemyName: state.enemyName }, turnResult, skippedEnemy: true };
    }

    const attackResult = enemyAttack();
    if (!attackResult || state.battleState === "gameover") return { poisonResult, attackResult };

    state.turn += 1;
    state.totalTurns += 1;
    const turnResult = startTurn();
    return { poisonResult, attackResult, turnResult };
  }

  function startBattle(type) {
    StateLayer.resetBattle(type);
    emit("onBattleStart", { type, state: StateLayer.state });
    return startTurn();
  }

  Game.combatEngine = {
    StateLayer,
    RuleLayer,
    EventLayer: { on, emit },
    TempoLayer,
    StatusLayer,
    EnemyLayer,
    on,
    emit,
    applyStatusEffect: (type, amount = 1) => StatusLayer.apply(type, amount),
    startBattle,
    startTurn,
    playCard,
    useEpicCard,
    endTurn,
    enemyAttack,
    getPressureLevel: () => TempoLayer.pressure()
  };
})();
