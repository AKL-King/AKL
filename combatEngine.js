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
        baseHp: 60,
        baseDamageMin: 6,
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
      if (role === "boss" && runIndex <= 1) return 1;
      if (role === "boss") return 1 + 0.3 * runIndex;
      if (role === "elite") return 1 + 0.15 * runIndex;
      return 1 + 0.1 * runIndex;
    },

    runDamageBonus(role) {
      const runIndex = this.runIndex();
      if (role === "boss" && runIndex <= 1) return 0;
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

    clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    },

    playerBehaviorAdjustment() {
      const state = StateLayer.state;
      const profile = state.playerAiProfile || { attacks: 0, blocks: 0 };
      if (profile.blocks >= 2 && profile.blocks > profile.attacks) {
        return { attackDelta: 0.1, reason: "antiDefense" };
      }
      if (profile.attacks >= 2 && profile.attacks > profile.blocks) {
        return { attackDelta: -0.1, reason: "antiAttack" };
      }
      return { attackDelta: 0, reason: "neutral" };
    },

    getBehaviorProbability(enemy) {
      const state = StateLayer.state;
      const hpRate = state.enemyMaxHp > 0 ? state.enemyHp / state.enemyMaxHp : 1;
      let baseAttackChance = 0.5;
      if (hpRate > 0.7) baseAttackChance = 0.6;
      if (hpRate < 0.3) baseAttackChance = 0.4;

      const randomOffset = Math.random() * 0.2 - 0.1;
      const adjustment = this.playerBehaviorAdjustment();
      const minAttackChance = enemy?.role === "boss" ? 0.3 : 0.18;
      const maxAttackChance = enemy?.role === "boss" ? 0.82 : 0.86;
      const attackChance = this.clamp(
        baseAttackChance + randomOffset + adjustment.attackDelta,
        minAttackChance,
        maxAttackChance
      );

      return {
        hpRate,
        attackChance,
        defendChance: 1 - attackChance,
        randomOffset,
        adaptation: adjustment.reason
      };
    },

    chooseCombatBehavior(enemy) {
      const probability = this.getBehaviorProbability(enemy);
      return {
        behavior: Math.random() < probability.attackChance ? "attack" : "defend",
        probability
      };
    },

    recordPlayerCardUse(card) {
      const state = StateLayer.state;
      state.playerAiProfile = state.playerAiProfile || { attacks: 0, blocks: 0 };
      if (card?.type === "attack") {
        state.playerAiProfile.attacks = Math.min(4, state.playerAiProfile.attacks + 1);
        state.playerAiProfile.blocks = Math.max(0, state.playerAiProfile.blocks - 0.25);
      }
      if (card?.type === "block") {
        state.playerAiProfile.blocks = Math.min(4, state.playerAiProfile.blocks + 1);
        state.playerAiProfile.attacks = Math.max(0, state.playerAiProfile.attacks - 0.25);
      }
    },

    decayPlayerProfile() {
      const state = StateLayer.state;
      if (!state.playerAiProfile) return;
      state.playerAiProfile.attacks *= 0.65;
      state.playerAiProfile.blocks *= 0.65;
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
      const state = StateLayer.state;
      const phaseTwo = state.enemyMaxHp > 0 && state.enemyHp <= state.enemyMaxHp * 0.5;
      if (phaseTwo) return this.buildSkeletonKingPhaseTwoIntent(enemy);

      const minDamage = enemy.damageMin || 6;
      const maxDamage = enemy.damageMax || 9;
      const rawDamage = Math.floor(Math.random() * (maxDamage - minDamage + 1)) + minDamage;
      const damage = this.scaledIntentDamage(rawDamage);
      const statusChance = enemy.statusChance || 1 / 3;
      const statusChanceLabel = `${Math.round(statusChance * 100)}%`;
      const statusPreview = Math.random() < 0.5 ? "bleed" : "poison";
      return {
        type: "attack",
        damage,
        statuses: [{
          type: statusPreview,
          label: `${statusChanceLabel}${this.bossStatusLabel(statusPreview)}`,
          chance: statusChance,
          weighted: false
        }],
        text: `Intent：${damage}伤害 + ${statusChanceLabel}${this.bossStatusLabel(statusPreview)}`,
        reason: "skeletonKingPhaseOne",
        bossPhase: 1,
        enemyName: enemy.name
      };
    },

    buildSkeletonKingPhaseTwoIntent(enemy) {
      const state = StateLayer.state;
      const armorGain = 6;
      const projectedArmor = (state.enemyArmor || 0) + armorGain;
      const damage = this.scaledIntentDamage(4 + projectedArmor);
      const statusChance = enemy.statusChance || 1 / 3;
      const statusChanceLabel = `${Math.round(statusChance * 100)}%`;
      const statusPreview = Math.random() < 0.5 ? "confuse" : "weak";
      return {
        type: "attack",
        damage,
        statuses: [{
          type: statusPreview,
          label: `${statusChanceLabel}${statusPreview === "confuse" ? "迷惑" : this.bossStatusLabel(statusPreview)}`,
          chance: statusChance,
          weighted: false
        }],
        armorGain,
        text: `Intent：自身+${armorGain}护甲，造成 ${damage} 伤害 + ${statusChanceLabel}${statusPreview === "confuse" ? "迷惑" : this.bossStatusLabel(statusPreview)}`,
        reason: "skeletonKingPhaseTwo",
        bossPhase: 2,
        enemyName: enemy.name
      };
    },

    checkSkeletonKingPhaseTransition() {
      const state = StateLayer.state;
      const enemy = state.enemy;
      if (enemy?.id !== "skeleton_king") return null;
      if (state.skeletonKingPhaseTwoTriggered) return null;
      if (state.enemyHp <= 0 || state.enemyMaxHp <= 0) return null;
      if (state.enemyHp > state.enemyMaxHp * 0.5) return null;

      state.skeletonKingPhaseTwoTriggered = true;
      state.skeletonKingPhase = 2;
      StatusLayer.apply("stun", 2);
      state.enemyIntent = this.buildSkeletonKingPhaseTwoIntent(enemy);
      const transition = {
        bossId: enemy.id,
        bossName: enemy.name,
        phase: 2,
        status: "stun",
        message: "骷髅王王座崩裂，进入第二阶段：你被眩晕，将跳过一个回合。"
      };
      emit("onBossPhaseTransition", { transition, enemy, state });
      return transition;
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

      const decision = enemy.id === "skeleton_king" ? null : this.chooseCombatBehavior(enemy);
      const playerLow = state.playerHp / state.maxPlayerHp <= 0.35;
      const playerArmored = state.playerShield > 0;
      let intent;

      if (enemy.id === "skeleton_king") {
        intent = this.buildSkeletonKingIntent(enemy);
      } else if (decision.behavior === "defend") {
        intent = this.buildDefendIntent(enemy);
        intent.reason = "probabilityDefend";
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

      if (decision) intent.aiDecision = decision.probability;
      state.enemyIntent = intent;
      emit("onEnemyIntent", { intent, enemy });
      if (decision) this.decayPlayerProfile();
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
      state.pressureLevel = 0;
      state.pressureTurnDamage = 0;
      state.pressureEnergyPenaltyApplied = false;
      state.playerAiProfile = { attacks: 0, blocks: 0 };
      state.statusEffects = StatusLayer.createEmpty();
      state.statusTickResult = null;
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
      state.skeletonKingPhase = 1;
      state.skeletonKingPhaseTwoTriggered = false;
      state.enemyDefeatHandled = false;
      state.epicSkillUsedThisBattle = {};
      state.epicSkillsSeenThisBattle = [];
      state.epicPoolDepletedThisBattle = false;
      state.nextCardEffectMultiplier = 1;
      state.hand = [];
      state.discardPile = [];
      state.usedPile = [];
      state.usedCards = state.usedPile;
      state.epicCardStatus = { nextCardDouble: state.nextCardEffectMultiplier === 2 };
      state.battleState = "playing";
      Game.EpicSkillSystem?.prepareBattleSlots();
    }
  };

  const TempoLayer = {
    pressure() {
      const state = StateLayer.state;
      return Math.max(0, state.shuffleCount || 0);
    },

    damageForLevel(level = this.pressure()) {
      const pressure = Math.max(0, level || 0);
      if (pressure <= 0) return 0;
      if (pressure >= 5) return 10;
      return pressure;
    },

    update() {
      const state = StateLayer.state;
      state.pressureLevel = this.pressure();
      state.fatigueDamage = this.damageForLevel(state.pressureLevel);
      return state.pressureLevel;
    },

    applyEnergyPenaltyIfNeeded() {
      const state = StateLayer.state;
      if ((state.shuffleCount || 0) < 2 || state.pressureEnergyPenaltyApplied) return false;
      state.pressureEnergyPenaltyApplied = true;
      state.turnEnergyLimit = RuleLayer.currentEnergyLimit();
      state.energy = Math.min(state.energy, state.turnEnergyLimit);
      return true;
    },

    enemyDamageMultiplier() {
      this.update();
      return 1;
    },

    turnDamage() {
      return this.damageForLevel(this.update());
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
        effects.stun.duration = Math.max(effects.stun.duration || 0, count);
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
      const pressurePenalty = state.pressureEnergyPenaltyApplied ? 1 : 0;
      const arrogancePenalty = state.arroganceEnergyPenalty ? 1 : 0;
      return Math.max(1, state.maxEnergy - pressurePenalty - arrogancePenalty) + state.nextTurnEnergyBonus;
    },

    canPlay(card) {
      const state = StateLayer.state;
      return Boolean(card)
        && state.battleState === "playing"
        && state.playerHp > 0
        && !StatusLayer.has("stun")
        && (state.echoFreeCardsThisTurn || (state.springFlowActive && card.type === "heal") || state.energy >= card.cost)
        && card.combatState !== "exhausted";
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

      if (card.type === "energy_surge") {
        state.nextTurnEnergyBonus = (state.nextTurnEnergyBonus || 0) + 1;
        if (!state.buffs.includes("energy-surge-next-turn")) state.buffs.push("energy-surge-next-turn");
        return { effectMultiplier, visualEffectValue: 1, amplified: false, energySurge: true };
      }

      effectMultiplier = state.nextCardEffectMultiplier;
      state.nextCardEffectMultiplier = 1;
      state.epicCardStatus = { ...(state.epicCardStatus || {}), nextCardDouble: false };
      state.buffs = state.buffs.filter(buff => buff !== "double-next-card");
      const hasCrimsonPact = state.crimsonPactActive && StatusLayer.has("bleed");
      if (state.crimsonPactActive && !hasCrimsonPact) state.crimsonPactActive = false;
      let rawValue = card.value * effectMultiplier;
      if (card.type === "attack" && state.attackCardsDoubleThisTurn) rawValue *= 2;
      if (hasCrimsonPact && card.type === "attack") rawValue += 3;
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
      if (card.type === "attack" && visualEffectValue > 0 && state.crimsonPactLifestealReady) {
        state.lastCrimsonLifesteal = Game.healPlayer(visualEffectValue);
        state.crimsonPactLifestealReady = false;
        state.buffs = state.buffs.filter(buff => buff !== "crimson-lifesteal");
      } else {
        state.lastCrimsonLifesteal = 0;
      }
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
      card.combatState = "discarded";
      state.discardPile.push(card);
      state.usedCards = state.usedPile || [];
      emit("onCardExhaust", { card, state: "discarded" });
    },

    handleDeckEmpty() {
      const state = StateLayer.state;
      if (state.deck.length > 0) return false;
      emit("onDeckEmpty", { state });

      if (state.discardPile.length > 0) {
        state.deck = state.discardPile;
        state.discardPile = [];
        Game.deckSystem.shuffle(state.deck);
        state.shuffleCount += 1;
        state.shuffleTriggeredThisTurn = true;
        TempoLayer.update();
        TempoLayer.applyEnergyPenaltyIfNeeded();
        emit("onShuffle", { shuffleCount: state.shuffleCount, state });
        return true;
      }

      return false;
    }
  };

  function drawOneCard() {
    const state = StateLayer.state;
    RuleLayer.handleDeckEmpty();
    if (state.deck.length === 0) return null;
    const card = state.deck.pop();
    card.combatState = "unused";
    state.hand.push(card);
    return card;
  }

  function drawMatchingCard(predicate) {
    const state = StateLayer.state;
    RuleLayer.handleDeckEmpty();
    if (state.deck.length === 0) return null;

    for (let index = state.deck.length - 1; index >= 0; index--) {
      const card = state.deck[index];
      if (!predicate(card)) continue;
      const [matchedCard] = state.deck.splice(index, 1);
      matchedCard.combatState = "unused";
      state.hand.push(matchedCard);
      return matchedCard;
    }

    return null;
  }

  function drawPearlBoxCards(amount = Game.baseDrawCount || 4) {
    const state = StateLayer.state;
    const targetAttackCount = 4;
    const totalDraw = Math.max(amount, targetAttackCount);
    let drawn = 0;
    let attackDrawn = 0;

    for (let i = 0; i < targetAttackCount; i++) {
      const card = drawMatchingCard(card => card.type === "attack");
      if (!card) break;
      drawn += 1;
      attackDrawn += 1;
    }

    while (drawn < totalDraw) {
      const card = drawOneCard();
      if (!card) break;
      drawn += 1;
      if (card.type === "attack") attackDrawn += 1;
    }

    state.pearlBoxNextDraw = false;
    state.buffs = state.buffs.filter(buff => buff !== "pearl-box-next-draw");
    state.pearlBoxLastAttackDrawn = attackDrawn;
    if (attackDrawn >= 4) {
      const before = state.godPower || 0;
      state.godPower = Math.min(state.godPowerMax || 1, before + 1);
      state.pearlBoxGodPowerRestored = state.godPower - before;
    } else {
      state.pearlBoxGodPowerRestored = 0;
    }
  }

  function drawCards(amount = Game.baseDrawCount || 4) {
    for (let i = 0; i < amount; i++) drawOneCard();
  }

  function startTurn() {
    const state = StateLayer.state;
    if (state.battleState === "gameover") return null;

    state.shuffleTriggeredThisTurn = false;
    state.statusTickResult = { bleedDamage: 0, poison: null };
    state.pearlBoxLastAttackDrawn = 0;
    state.pearlBoxGodPowerRestored = 0;
    state.cardsPlayedThisTurn = 0;
    const bleedDamage = StatusLayer.tickBleed();
    if (bleedDamage > 0) {
      state.statusTickResult.bleedDamage = RuleLayer.applyPlayerDamage(bleedDamage, { statusType: "bleed" });
    }
    if (state.crimsonPactActive && !StatusLayer.has("bleed")) {
      state.crimsonPactActive = false;
      state.crimsonPactLifestealReady = false;
      state.buffs = state.buffs.filter(buff => buff !== "crimson-pact");
      state.buffs = state.buffs.filter(buff => buff !== "crimson-lifesteal");
    }
    if (state.battleState === "gameover") return { bleedDamage, defeated: true };

    state.turnEnergyLimit = RuleLayer.currentEnergyLimit();
    state.energy = state.turnEnergyLimit;
    state.nextTurnEnergyBonus = 0;
    state.buffs = state.buffs.filter(buff => buff !== "energy-surge-next-turn");
    if (StatusLayer.has("confuse")) {
      state.turnEnergyLimit = Math.max(0, state.turnEnergyLimit - 1);
      state.energy = Math.min(state.energy, state.turnEnergyLimit);
    }
    if (StatusLayer.has("stun")) {
      state.turnEnergyLimit = 0;
      state.energy = 0;
    }
    if (state.pearlBoxNextDraw) drawPearlBoxCards(Game.baseDrawCount || 4);
    else drawCards(Game.baseDrawCount || 4);
    Game.EpicSkillSystem?.refillSlots();

    const pressureLevel = TempoLayer.update();
    const tempoDamage = TempoLayer.turnDamage();
    state.pressureTurnDamage = 0;
    if (tempoDamage > 0) {
      state.pressureTurnDamage = RuleLayer.applyPlayerDamage(tempoDamage);
    }

    EnemyLayer.generateIntent();

    emit("onTurnStart", { pressureLevel, tempoDamage, bleedDamage: state.statusTickResult.bleedDamage, state });
    return {
      pressureLevel,
      tempoDamage,
      bleedDamage: state.statusTickResult.bleedDamage,
      shuffleTriggered: state.shuffleTriggeredThisTurn,
      pearlBoxAttackDrawn: state.pearlBoxLastAttackDrawn || 0,
      pearlBoxGodPowerRestored: state.pearlBoxGodPowerRestored || 0
    };
  }

  function playCard(index) {
    const state = StateLayer.state;
    if (state.mapOverlayOpen || state.battleState === "gameover") return { ok: false };

    const card = state.hand[index];
    if (!RuleLayer.canPlay(card)) {
      return { ok: false, reason: card && state.energy < card.cost ? "energy" : "invalid", card };
    }

    EnemyLayer.recordPlayerCardUse(card);
    emit("onCardPlay", { card, index, state });
    state.lastThornDamage = 0;
    state.lastEnemyArmorBlocked = 0;
    state.lastCrimsonLifesteal = 0;
    const energyFree = Boolean(state.echoFreeCardsThisTurn || (state.springFlowActive && card.type === "heal"));
    if (!energyFree) state.energy -= card.cost;

    const effect = RuleLayer.applyCardEffect(card);
    let arroganceBonusDamage = 0;
    if ((state.arroganceBonusQueue || []).length > 0) {
      arroganceBonusDamage = state.arroganceBonusQueue.shift();
      Game.applyCardEffect("attack", arroganceBonusDamage);
      EnemyLayer.syncHp();
    }
    const [playedCard] = state.hand.splice(index, 1);
    RuleLayer.exhaustCard(playedCard);
    state.cardsPlayedThisTurn = (state.cardsPlayedThisTurn || 0) + 1;
    const phaseTransition = state.enemyHp > 0 ? EnemyLayer.checkSkeletonKingPhaseTransition() : null;
    resolveEnemyDefeat();
    TempoLayer.update();

    return {
      ok: true,
      card,
      effectMultiplier: effect.effectMultiplier,
      visualEffectValue: effect.visualEffectValue,
      amplified: effect.amplified,
      energySurge: effect.energySurge || false,
      energyFree,
      arroganceBonusDamage,
      springFlowArmor: state.lastSpringFlowArmor || 0,
      selfDamage: 0,
      thornDamage: state.lastThornDamage || 0,
      enemyArmorBlocked: state.lastEnemyArmorBlocked || 0,
      crimsonLifesteal: state.lastCrimsonLifesteal || 0,
      phaseTransition
    };
  }

  function useEpicCard(index) {
    const state = StateLayer.state;
    if (state.mapOverlayOpen || state.battleState !== "playing" || state.playerHp <= 0) {
      return { ok: false, reason: "state" };
    }

    const card = state.epicSlots?.[index];
    if (!card) return { ok: false, reason: "empty-slot" };
    const skillId = card.id || (card.type === "amplify" ? "echo" : card.type);
    if (skillId === "arrogance" && (state.cardsPlayedThisTurn || 0) > 0) {
      return { ok: false, reason: "arrogance-first-card", card, message: "狂妄已被限制：必须作为本回合第一张卡使用" };
    }

    const godCost = skillId === "arrogance"
      ? Math.max(1, state.godPower || 0)
      : (Number.isFinite(card.godCost) ? card.godCost : 1);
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

    const finishEpicUse = (epicEffectResult = null, options = {}) => {
      emit("onEpicCardUse", { card, index, skillId, godCost, state });
      state.cardsPlayedThisTurn = (state.cardsPlayedThisTurn || 0) + 1;
      Game.EpicSkillSystem?.markSlotUsed(index);
      const refilledSlots = state.battleState === "playing"
        ? (Game.EpicSkillSystem?.refillSlots() || 0)
        : 0;
      const phaseTransition = !options.skipPhaseTransition && state.enemyHp > 0
        ? EnemyLayer.checkSkeletonKingPhaseTransition()
        : null;
      resolveEnemyDefeat();
      return { ok: true, card, skillId, godCost, epicEffectResult, refilledSlots, phaseTransition };
    };
    if (skillId === "echo" || card.type === "amplify") {
      state.nextCardEffectMultiplier = 2;
      state.echoFreeCardsThisTurn = true;
      state.epicCardStatus = { ...(state.epicCardStatus || {}), nextCardDouble: true };
      if (!state.buffs.includes("double-next-card")) state.buffs.push("double-next-card");
      if (!state.buffs.includes("echo-free-cards")) state.buffs.push("echo-free-cards");
    }

    if (skillId === "dimensional_blade") {
      state.attackCardsDoubleThisTurn = true;
      if (!state.buffs.includes("dimensional-blade")) state.buffs.push("dimensional-blade");
    }

    if (skillId === "fate_barrier") {
      const oldShield = state.playerShield;
      state.playerShield += 5;
      state.playerShield *= 2;
      const poison = StatusLayer.ensure().poison;
      poison.stacks = [];
      StatusLayer.syncStack("poison");
      if (state.playerShield > oldShield) Game.triggerCardEffect("block", state.playerShield - oldShield);
    }

    if (skillId === "crimson_pact") {
      StatusLayer.apply("bleed", 1);
      state.crimsonPactActive = true;
      state.crimsonPactLifestealReady = true;
      if (!state.buffs.includes("crimson-pact")) state.buffs.push("crimson-pact");
      if (!state.buffs.includes("crimson-lifesteal")) state.buffs.push("crimson-lifesteal");
    }

    if (skillId === "supreme_mana") {
      state.skipNextEnemyAction = true;
      state.epicSkillUsedThisBattle = { ...(state.epicSkillUsedThisBattle || {}), supreme_mana: true };
    }

    let epicEffectResult = null;

    if (skillId === "fate_crystal") {
      const spentEnergy = Math.max(0, state.energy || 0);
      const effectiveEnergy = Math.min(4, spentEnergy);
      state.energy = 0;
      epicEffectResult = { spentEnergy, damage: 0, heal: 0, block: 0 };

      if (effectiveEnergy >= 4) {
        epicEffectResult.damage = Game.applyCardEffect("attack", 50);
        if (resolveEnemyDefeat()) return finishEpicUse(epicEffectResult, { skipPhaseTransition: true });
        epicEffectResult.heal = Game.healPlayer(10);
        epicEffectResult.block = Game.applyCardEffect("block", 5);
      } else if (effectiveEnergy === 3) {
        epicEffectResult.damage = Game.applyCardEffect("attack", 30);
        if (resolveEnemyDefeat()) return finishEpicUse(epicEffectResult, { skipPhaseTransition: true });
        epicEffectResult.heal = Game.healPlayer(10);
      } else if (effectiveEnergy === 2) {
        epicEffectResult.damage = Game.applyCardEffect("attack", 35);
        if (resolveEnemyDefeat()) return finishEpicUse(epicEffectResult, { skipPhaseTransition: true });
      } else if (effectiveEnergy === 1) {
        epicEffectResult.heal = Game.healPlayer(6);
        epicEffectResult.block = Game.applyCardEffect("block", 10);
      }
      EnemyLayer.syncHp();
    }

    if (skillId === "pearl_box") {
      state.pearlBoxNextDraw = true;
      if (!state.buffs.includes("pearl-box-next-draw")) state.buffs.push("pearl-box-next-draw");
      epicEffectResult = { nextDrawAttackPriority: true };
    }

    if (skillId === "trample") {
      const playerArmorDestroyed = Math.max(0, state.playerShield || 0);
      const enemyArmorDestroyed = Math.max(0, state.enemyArmor || 0);
      const totalArmorDestroyed = playerArmorDestroyed + enemyArmorDestroyed;
      state.playerShield = 0;
      state.enemyArmor = 0;
      const damage = Game.applyCardEffect("attack", totalArmorDestroyed);
      if (resolveEnemyDefeat()) {
        epicEffectResult = { playerArmorDestroyed, enemyArmorDestroyed, totalArmorDestroyed, damage, backlash: 0, bonusArmor: 0 };
        return finishEpicUse(epicEffectResult, { skipPhaseTransition: true });
      }
      let backlash = 0;
      let bonusArmor = 0;
      if (totalArmorDestroyed < 10) {
        backlash = RuleLayer.applyPlayerDamage(3);
      } else {
        bonusArmor = 5;
        state.playerShield += bonusArmor;
        Game.triggerCardEffect?.("block", bonusArmor);
      }
      EnemyLayer.syncHp();
      epicEffectResult = { playerArmorDestroyed, enemyArmorDestroyed, totalArmorDestroyed, damage, backlash, bonusArmor };
    }

    if (skillId === "spring_flow") {
      state.springFlowActive = true;
      if (!state.buffs.includes("spring-flow")) state.buffs.push("spring-flow");
      epicEffectResult = { healCardsFree: true, healToArmor: true };
    }

    if (skillId === "arrogance") {
      state.godPower = 0;
      state.arroganceEnergyPenalty = true;
      state.turnEnergyLimit = RuleLayer.currentEnergyLimit();
      state.energy = Math.min(state.energy, state.turnEnergyLimit);
      state.statusEffects = StatusLayer.createEmpty();
      state.arroganceBonusQueue = [28, 42];
      state.buffs = state.buffs.filter(buff => !["arrogance-window"].includes(buff));
      state.buffs.push("arrogance-window");
      epicEffectResult = { bonusQueue: [...state.arroganceBonusQueue], energyPenalty: 1, clearedStatuses: true };
    }

    return finishEpicUse(epicEffectResult);
  }

  function resolveEnemyDefeat() {
    const state = StateLayer.state;
    if (state.enemyHp > 0) return false;
    if (state.enemyDefeatHandled) return true;
    if (state.battleState !== "playing") return true;
    if (state.battleState === "gameover") return true;
    state.enemyDefeatHandled = true;
    state.enemyHp = 0;
    EnemyLayer.syncHp();
    emit("enemyDefeated", { state, enemy: state.enemy });
    return true;
  }

  function discardHand() {
    const state = StateLayer.state;
    state.hand.forEach(card => { card.combatState = "discarded"; });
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

    state.playerShield = Math.max(0, state.playerShield - blockedDamage);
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
    state.echoFreeCardsThisTurn = false;
    state.buffs = state.buffs.filter(buff => buff !== "echo-free-cards");
    state.springFlowActive = false;
    state.buffs = state.buffs.filter(buff => buff !== "spring-flow");
    state.arroganceBonusQueue = [];
    state.buffs = state.buffs.filter(buff => buff !== "arrogance-window");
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
    resolveEnemyDefeat,
    endTurn,
    enemyAttack,
    getPressureLevel: () => TempoLayer.pressure()
  };
})();
