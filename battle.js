(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  function wait(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
  }

  function ensureBossCinematicOverlay() {
    let overlay = document.getElementById("boss-cinematic-overlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "boss-cinematic-overlay";
    overlay.className = "boss-cinematic-overlay";
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="boss-cinematic-fog"></div>
      <div class="boss-cinematic-edge-flames"></div>
      <div class="boss-cinematic-soul-particles"></div>
      <div class="boss-cinematic-bone-dust"></div>
      <div class="boss-cinematic-sigil"></div>
      <div class="boss-cinematic-crown">♛</div>
      <div class="boss-cinematic-silhouette"></div>
      <div class="boss-cinematic-necrofire"></div>
      <div class="boss-cinematic-copy">
        <div class="boss-cinematic-title"></div>
        <div class="boss-cinematic-subtitle"></div>
      </div>
      <div class="boss-cinematic-shockwave"></div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  function setBossCinematicText(title, subtitle = "") {
    const overlay = ensureBossCinematicOverlay();
    overlay.querySelector(".boss-cinematic-title").textContent = title;
    overlay.querySelector(".boss-cinematic-subtitle").textContent = subtitle;
    return overlay;
  }

  function playBossEntranceAnimation() {
    const enemyElement = Game.ui.enemyCharacter;
    const messageElement = Game.ui.message;
    if (!enemyElement) return;

    enemyElement.classList.remove("boss-entrance");
    void enemyElement.offsetWidth;
    enemyElement.classList.add("boss-entrance");

    messageElement?.classList.remove("boss-entrance-message");
    void messageElement?.offsetWidth;
    messageElement?.classList.add("boss-entrance-message");

    window.setTimeout(() => {
      enemyElement.classList.remove("boss-entrance");
      messageElement?.classList.remove("boss-entrance-message");
    }, 1100);
  }

  async function playBossTransition() {
    const overlay = setBossCinematicText("", "");
    overlay.hidden = false;
    overlay.className = "boss-cinematic-overlay boss-transition-cinematic active";
    document.body.classList.add("boss-cinematic-shake", "boss-cinematic-heavy-shake");
    await wait(980);
    document.body.classList.remove("boss-cinematic-heavy-shake");
  }

  async function playSkeletonKingEntrance() {
    const overlay = ensureBossCinematicOverlay();
    overlay.className = "boss-cinematic-overlay skeleton-king-entrance active";
    document.body.classList.add("boss-cinematic-impact-shake");
    await wait(1280);
    document.body.classList.remove("boss-cinematic-impact-shake");
  }

  async function showBossTitleCard() {
    const overlay = setBossCinematicText("骷髅王降临", "亡者王座的支配者");
    overlay.className = "boss-cinematic-overlay boss-title-card active";
    await wait(1020);
  }

  function applyBossIdleAura() {
    const enemyElement = Game.ui.enemyCharacter;
    const battleScreen = Game.ui.battleScreen;
    battleScreen?.classList.add("boss-battle-atmosphere", "skeleton-king-domain");
    enemyElement?.classList.add("boss-idle-aura", "skeleton-king-idle");
  }

  async function playBossEntranceCinematic() {
    await playBossTransition();
    await playSkeletonKingEntrance();
    await showBossTitleCard();
    const overlay = ensureBossCinematicOverlay();
    overlay.classList.add("closing");
    await wait(260);
    document.body.classList.remove("boss-cinematic-shake");
    overlay.hidden = true;
    overlay.className = "boss-cinematic-overlay";
  }

  function playBossBattleStartEffect() {
    const enemyElement = Game.ui.enemyCharacter;
    const battleScreen = Game.ui.battleScreen;
    if (!enemyElement) return;

    applyBossIdleAura();
    enemyElement.classList.remove("boss-battle-start");
    void enemyElement.offsetWidth;
    enemyElement.classList.add("boss-battle-start");
    playBossEntranceAnimation();

    window.setTimeout(() => {
      enemyElement.classList.remove("boss-battle-start");
    }, 1200);
  }

  async function playPhaseFreezeEffect() {
    const enemyElement = Game.ui.enemyCharacter;
    const battleScreen = Game.ui.battleScreen;
    const overlay = setBossCinematicText("", "");

    overlay.hidden = false;
    overlay.className = "boss-cinematic-overlay skeleton-phase-freeze active";
    document.body.classList.add("boss-phase-low-shake");
    battleScreen?.classList.add("boss-phase-freeze-screen");

    if (enemyElement) {
      enemyElement.classList.remove("boss-phase-freeze", "boss-phase-armor-break", "boss-phase-reform");
      void enemyElement.offsetWidth;
      enemyElement.classList.add("boss-phase-freeze");
    }

    await wait(520);
    enemyElement?.classList.remove("boss-phase-freeze");
    document.body.classList.remove("boss-phase-low-shake");
  }

  async function playArmorBreakEffect() {
    const enemyElement = Game.ui.enemyCharacter;
    const battleScreen = Game.ui.battleScreen;
    const overlay = ensureBossCinematicOverlay();

    overlay.className = "boss-cinematic-overlay skeleton-phase-armor-break active";
    document.body.classList.add("boss-cinematic-impact-shake");
    battleScreen?.classList.add("boss-phase-impact-zoom");

    if (enemyElement) {
      enemyElement.classList.remove("boss-phase-armor-break");
      void enemyElement.offsetWidth;
      enemyElement.classList.add("boss-phase-armor-break");
    }

    await wait(760);
    document.body.classList.remove("boss-cinematic-impact-shake");
    enemyElement?.classList.remove("boss-phase-armor-break");
  }

  async function playReformEffect() {
    const enemyElement = Game.ui.enemyCharacter;
    const battleScreen = Game.ui.battleScreen;
    const overlay = ensureBossCinematicOverlay();

    overlay.className = "boss-cinematic-overlay skeleton-phase-reform active";
    battleScreen?.classList.add("skeleton-phase-two-domain");

    if (enemyElement) {
      enemyElement.classList.remove("boss-phase-reform");
      void enemyElement.offsetWidth;
      enemyElement.classList.add("boss-phase-reform", "boss-phase-two-aura", "skeleton-king-phase-two");
    }

    await wait(920);
    enemyElement?.classList.remove("boss-phase-reform");
  }

  async function showPhaseChangeText() {
    const overlay = setBossCinematicText("骷髅王进入狂暴阶段", "亡灵之王苏醒真正力量");
    overlay.className = "boss-cinematic-overlay skeleton-phase-title active";
    await wait(900);
  }

  async function playSkeletonKingPhaseTransition(transition = {}) {
    const overlay = ensureBossCinematicOverlay();
    const battleScreen = Game.ui.battleScreen;

    await playPhaseFreezeEffect();
    await playArmorBreakEffect();
    await playReformEffect();
    await showPhaseChangeText();

    overlay.classList.add("closing");
    await wait(220);
    overlay.hidden = true;
    overlay.className = "boss-cinematic-overlay";
    battleScreen?.classList.remove("boss-phase-freeze-screen", "boss-phase-impact-zoom");
    battleScreen?.classList.add("skeleton-phase-two-domain");

    if (Game.ui.message && transition.message) {
      Game.ui.message.textContent = transition.message;
    }
  }

  function playBossPhaseTransitionEffect(transition = {}) {
    playSkeletonKingPhaseTransition(transition);
  }

  async function playBossDeathCinematic(onComplete) {
    const enemyElement = Game.ui.enemyCharacter;
    const overlay = setBossCinematicText("骷髅王已被击败", "亡灵王座正在崩解");

    overlay.hidden = false;
    overlay.className = "boss-cinematic-overlay boss-death-cinematic active";
    document.body.classList.add("boss-cinematic-shake");

    if (enemyElement) {
      enemyElement.classList.remove("boss-death-cinematic");
      void enemyElement.offsetWidth;
      enemyElement.classList.add("boss-death-cinematic");
    }

    await wait(1250);
    document.body.classList.remove("boss-cinematic-shake");
    overlay.classList.add("closing");
    await wait(260);
    overlay.hidden = true;
    overlay.className = "boss-cinematic-overlay";
    enemyElement?.classList.remove("boss-death-cinematic", "boss-idle-aura", "skeleton-king-idle", "boss-phase-two-aura");
    if (typeof onComplete === "function") onComplete();
  }

  function getPressureLevel() {
    return Game.combatEngine.getPressureLevel();
  }

  function startTurn() {
    const state = Game.state;
    if (state.battleState === "gameover") return;

    const result = Game.combatEngine.startTurn();
    if (!result) return;
    Game.renderHand();
    const shuffleNotice = state.shuffleTriggeredThisTurn
      ? ` 抽牌堆耗尽，弃牌堆洗回抽牌堆：压力升至 ${state.shuffleCount} 级${state.pressureEnergyPenaltyApplied ? "，本场最大能量已削减1点" : ""}。`
      : "";
    const pressureNotice = result.tempoDamage > 0
      ? ` 压力等级 ${result.pressureLevel}：你受到 ${result.tempoDamage} 点持续伤害。`
      : ` 当前压力等级：${result.pressureLevel}。`;
    const statusNotice = result.bleedDamage > 0
      ? ` 流血触发：你受到 ${result.bleedDamage} 点真实伤害。`
      : "";
    const pearlNotice = result.pearlBoxAttackDrawn > 0
      ? ` 珍珠匣子生效：本回合抽到 ${result.pearlBoxAttackDrawn} 张攻击牌${result.pearlBoxGodPowerRestored > 0 ? "，回复1点神力" : ""}。`
      : "";
    Game.ui.message.textContent = `第 ${state.turn} 回合开始：你抽了 ${Game.baseDrawCount || 4} 张卡，能量恢复至 ${state.turnEnergyLimit} 点。${statusNotice}${pearlNotice}${shuffleNotice}${pressureNotice}`;
    Game.updateDisplay();
  }

  function playCard(index) {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (state.battleState === "gameover") return;

    const card = state.hand[index];

    const result = Game.combatEngine.playCard(index);
    if (!result.ok) {
      if (result.reason === "energy" && card) {
      Game.ui.message.textContent = `能量不足，无法使用${card.name}。`;
      }
      return;
    }
    if (result.amplified) {
      Game.ui.message.textContent = `你使用了${card.name}：下一张攻击、防御或治疗牌效果翻倍。剩余能量：${state.energy}。`;
    } else if (card.type === "attack") {
      Game.ui.message.textContent = `你使用了${card.name}${result.effectMultiplier > 1 ? "（命运回响 ×2）" : ""}，对敌人造成 ${result.visualEffectValue} 点伤害。剩余能量：${state.energy}。`;
    } else if (card.type === "block") {
      Game.ui.message.textContent = `你使用了${card.name}${result.effectMultiplier > 1 ? "（命运回响 ×2）" : ""}，获得 ${result.visualEffectValue} 点护盾。剩余能量：${state.energy}。`;
    } else if (card.type === "heal") {
      Game.ui.message.textContent = `你使用了${card.name}${result.effectMultiplier > 1 ? "（命运回响 ×2）" : ""}，恢复 ${result.visualEffectValue} 点生命值。剩余能量：${state.energy}。`;
    } else if (card.type === "energy_surge") {
      Game.ui.message.textContent = `你使用了${card.name}：本卡不消耗能量，下一回合能量 +1。剩余能量：${state.energy}。`;
    }
    if (result.selfDamage > 0) {
      Game.ui.message.textContent += ` 洗牌惩罚触发：你受到 ${result.selfDamage} 点自伤。`;
    }
    if (result.energyFree) {
      Game.ui.message.textContent += " 回响生效：本回合出牌不消耗能量。";
    }
    if (result.crimsonLifesteal > 0) {
      Game.ui.message.textContent += ` 猩红契约吸血：回复 ${result.crimsonLifesteal} 点生命。`;
    }
    if (result.enemyArmorBlocked > 0) {
      Game.ui.message.textContent += ` 敌人护甲抵消 ${result.enemyArmorBlocked} 点伤害。`;
    }
    if (result.thornDamage > 0) {
      Game.ui.message.textContent += ` ${state.enemyName}反击：你受到 ${result.thornDamage} 点反伤。`;
    }
    if (result.phaseTransition) {
      playBossPhaseTransitionEffect(result.phaseTransition);
      Game.playStatusApplyEffects(["stun"]);
      Game.ui.message.textContent += ` ${result.phaseTransition.message}`;
    }
    Game.renderHand();

    if (state.battleState === "gameover") return;
    Game.updateDisplay();
  }

  function endTurn() {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (state.battleState === "gameover") return;
    if (state.playerHp <= 0 || state.battleState !== "playing") return;

    const result = Game.combatEngine.endTurn();
    Game.renderHand();
    if (!result || !result.attackResult || state.battleState === "gameover") return;
    const attackResult = result.attackResult;
    if (state.battleState === "gameover") return;
    const poison = result.poisonResult;
    if (poison && poison.shieldLoss > 0 && poison.hpDamage === 0) {
      Game.playPoisonEffect(poison.stackDamage || poison.hpDamage || 0);
    }
    if (result.skippedEnemy || attackResult.skipped) {
      const pearlNotice = result.turnResult?.pearlBoxAttackDrawn > 0
        ? ` 珍珠匣子生效：抽到 ${result.turnResult.pearlBoxAttackDrawn} 张攻击牌${result.turnResult.pearlBoxGodPowerRestored > 0 ? "，回复1点神力" : ""}。`
        : "";
      Game.ui.message.textContent = `无上法力生效：${state.enemyName}跳过了行动。第 ${state.turn} 回合开始，抽取 ${Game.baseDrawCount || 4} 张卡，能量恢复至 ${state.turnEnergyLimit} 点。${pearlNotice}`;
      Game.updateDisplay();
      return;
    }
    const shuffleNotice = state.shuffleTriggeredThisTurn
      ? ` 抽牌堆耗尽，弃牌堆洗回抽牌堆：压力升至 ${state.shuffleCount} 级${state.pressureEnergyPenaltyApplied ? "，本场最大能量已削减1点" : ""}。`
      : "";
    const pressureNotice = state.pressureTurnDamage > 0
      ? ` 压力等级 ${state.pressureLevel}：你受到 ${state.pressureTurnDamage} 点持续伤害。`
      : ` 当前压力等级：${state.pressureLevel}。`;
    const poisonNotice = poison && (poison.shieldLoss > 0 || poison.hpDamage > 0)
      ? ` 中毒触发：护盾损耗 ${poison.shieldLoss}，生命损失 ${poison.hpDamage}。`
      : "";
    const bleedNotice = result.turnResult?.bleedDamage > 0
      ? ` 流血触发：你受到 ${result.turnResult.bleedDamage} 点真实伤害。`
      : "";
    const pearlNotice = result.turnResult?.pearlBoxAttackDrawn > 0
      ? ` 珍珠匣子生效：抽到 ${result.turnResult.pearlBoxAttackDrawn} 张攻击牌${result.turnResult.pearlBoxGodPowerRestored > 0 ? "，回复1点神力" : ""}。`
      : "";
    if (attackResult.appliedStatuses?.length) Game.playStatusApplyEffects(attackResult.appliedStatuses);
    const critNotice = attackResult.critical ? " 暴击！" : "";
    const statusNotice = attackResult.appliedStatuses?.length
      ? ` ${attackResult.enemyName}施加了：${attackResult.appliedStatuses.join(" / ")}。`
      : "";
    const defendNotice = attackResult.defended
      ? `${attackResult.enemyName || "敌人"}采取防御，获得 ${attackResult.armorGain} 点护甲。`
      : "";
    const armorGainNotice = !attackResult.defended && attackResult.armorGain
      ? ` ${attackResult.enemyName}获得 ${attackResult.armorGain} 点护甲。`
      : "";
    const enemyHealNotice = poison?.enemyHeal ? ` ${state.enemyName}因毒伤回复 ${poison.enemyHeal} HP。` : "";
    const attackNotice = attackResult.defended
      ? defendNotice
      : `${attackResult.enemyName || "敌人"}造成 ${attackResult.enemyDamage} 点攻击伤害。${critNotice}护盾抵消 ${attackResult.blockedDamage} 点，你受到 ${attackResult.hpDamage} 点伤害。${statusNotice}${armorGainNotice}`;
    Game.ui.message.textContent = `${poisonNotice}${enemyHealNotice}${attackNotice}第 ${state.turn} 回合开始，抽取 ${Game.baseDrawCount || 4} 张卡，能量恢复至 ${state.turnEnergyLimit} 点。${bleedNotice}${pearlNotice}${shuffleNotice}${pressureNotice}`;
    Game.updateDisplay();
  }

  function enemyAttack() {
    return Game.combatEngine.enemyAttack();
  }

  function showGameOver() {
    const state = Game.state;
    const ui = Game.ui;

    if (Game.rollbackToBattleCheckpoint?.()) return;

    state.playerHp = 0;
    state.gameState = "gameover";
    state.battleState = "gameover";
    if (ui.reviveCost) ui.reviveCost.textContent = Math.ceil((state.gold || 0) / 2);
    ui.gameoverTurn.textContent = state.totalTurns;
    ui.gameoverKills.textContent = state.completedBattles;
    ui.gameoverProgress.textContent = `第 ${Math.min(state.mapLevel, state.finalMapLevel)} / ${state.finalMapLevel} 层`;

    ui.handArea.hidden = true;
    ui.endTurn.hidden = true;
    ui.battleScreen.hidden = true;
    ui.rewardPanel.hidden = true;
    ui.mapPanel.hidden = true;
    ui.shopPanel.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.gameoverPanel.hidden = false;
    Game.updateDisplay();
  }

  function showVictoryScreen() {
    const state = Game.state;
    const ui = Game.ui;

    if (state.currentNodeType === "boss") {
      showBossVictory();
      return;
    }

    state.battleState = "reward";
    state.completedBattles += 1;
    const goldReward = Game.calculateGoldReward();
    state.gold += goldReward;
    ui.message.textContent = `战斗结束：${state.enemyName || "敌人"}被击败了！获得 ${goldReward} 金币。`;

    const isElite = state.currentNodeType === "elite";
    ui.rewardMessage.textContent = isElite
      ? "精英战斗胜利！选择一张强化卡加入卡组"
      : "选择一张卡牌，永久加入你的卡组";
    ui.rewardOptions.innerHTML = "";
    ui.continueBattle.hidden = true;
    ui.rewardPanel.hidden = false;

    const energySurgeShouldDrop = isElite
      && Game.canDropEnergySurge()
      && Math.random() < 0.35;
    const energySurgeIndex = energySurgeShouldDrop ? Math.floor(Math.random() * 3) : -1;

    for (let i = 0; i < 3; i++) {
      const rewardCard = i === energySurgeIndex
        ? Game.createEnergySurgeCard()
        : Game.createRandomCard(isElite ? 1 : 0.25);
      const button = document.createElement("button");
      button.type = "button";
      button.className = Game.cardClass(rewardCard);
      button.innerHTML = Game.cardMarkup(rewardCard);
      button.addEventListener("click", () => chooseReward(rewardCard, button));
      ui.rewardOptions.appendChild(button);
    }
  }

  function chooseReward(card, sourceElement) {
    const state = Game.state;
    const ui = Game.ui;
    if (state.battleState !== "reward") return;

    state.deck.push({ ...card });
    if (card.id === "energy_surge" || card.type === "energy_surge") Game.markEnergySurgeObtained();
    Game.showCardAcquired(card, sourceElement);
    state.battleState = "rewardSelected";
    ui.rewardMessage.textContent = `${card.name}已加入卡组！`;
    ui.rewardOptions.querySelectorAll("button").forEach(button => {
      button.disabled = true;
    });
    ui.continueBattle.hidden = false;
    Game.updateDisplay();
  }

  function returnToMap() {
    const state = Game.state;
    const ui = Game.ui;
    if (state.battleState !== "rewardSelected") return;

    Game.deckSystem.consolidateDeck();
    state.playerShield = 0;

    if (state.nodeInProgress) state.nodeInProgress = false;

    ui.rewardPanel.hidden = true;
    ui.rewardOptions.innerHTML = "";
    ui.continueBattle.hidden = true;
    Game.renderHand();
    Game.map.show("战斗完成。请选择下一条路线。");
  }

  function startBattleCore(type) {
    const state = Game.state;
    const ui = Game.ui;

    ui.mapPanel.hidden = true;
    ui.battleScreen.hidden = false;
    ui.rewardPanel.hidden = true;
    if (type !== "boss") {
      ui.battleScreen.classList.remove("boss-battle-atmosphere", "skeleton-king-domain", "skeleton-phase-two-domain", "boss-phase-freeze-screen", "boss-phase-impact-zoom");
      ui.enemyCharacter?.classList.remove("boss-idle-aura", "skeleton-king-idle", "boss-phase-two-aura", "skeleton-king-phase-two");
    }
    Game.combatEngine.startBattle(type);
    Game.renderHand();
    if (type === "boss") {
      const bossMinDamage = state.enemy?.damageMin || 5;
      const bossMaxDamage = state.enemy?.damageMax || 9;
      ui.message.textContent = `💀 BOSS战开始！${state.enemyName} 拥有 ${state.enemyMaxHp} 点 HP，攻击力为 ${bossMinDamage}～${bossMaxDamage}，并会根据战场施加异常状态。`;
      playBossBattleStartEffect();
    } else if (type === "elite") {
      ui.message.textContent = `精英战斗开始！${state.enemyName} 拥有 ${state.enemyMaxHp} 点 HP。`;
    } else {
      ui.message.textContent = `战斗开始！${state.enemyName} 拥有 ${state.enemyMaxHp} 点 HP。`;
    }
    Game.updateDisplay();
  }

  function startBattle(type) {
    const state = Game.state;

    if (state.battleState === "gameover") return;
    if (type === "boss" && state.bossDefeated) return;
    if (Game.isDeckOverloaded()) {
      Game.showDeckOverload(type);
      return;
    }

    if (type === "boss") {
      Game.ui.mapPanel.hidden = true;
      Game.ui.battleScreen.hidden = true;
      playBossEntranceCinematic().then(() => startBattleCore(type));
      return;
    }

    startBattleCore(type);
  }

  function showBossVictory() {
    const state = Game.state;
    if (state.battleState === "bossDeath") return;

    state.battleState = "bossDeath";
    state.gameState = "boss";
    Game.renderHand();
    Game.updateDisplay();
    playBossDeathCinematic(showBossRewardPanel);
  }

  function showBossRewardPanel() {
    const state = Game.state;
    const ui = Game.ui;
    const epicReward = Game.createEpicReward();

    state.battleState = "bossReward";
    state.gameState = "boss";
    state.bossDefeated = true;
    state.completedBattles += 1;
    const bossGoldReward = Game.calculateGoldReward();
    state.gold += bossGoldReward;
    state.pendingBossReward = epicReward;

    ui.battleScreen.hidden = true;
    ui.mapPanel.hidden = true;
    ui.shopPanel.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.bossVictoryPanel.hidden = false;
    ui.bossRewardCard.innerHTML = "";
    ui.bossRewardStatus.textContent = epicReward
      ? `You have obtained a Unique Epic Skill! +${bossGoldReward} Gold`
      : `All Epic Skills Owned! +${bossGoldReward} Gold`;
    ui.claimBossReward.hidden = false;
    ui.claimBossReward.disabled = false;

    if (epicReward) {
      const cardElement = document.createElement("div");
      cardElement.className = `${Game.cardClass(epicReward)} boss-epic-card`;
      cardElement.innerHTML = Game.cardMarkup(epicReward);
      ui.bossRewardCard.appendChild(cardElement);
    } else {
      ui.bossRewardCard.textContent = "史诗技能已全部收集，本次Boss不再重复掉落。";
    }
    Game.updateDisplay();
  }

  function claimBossReward() {
    const state = Game.state;
    const ui = Game.ui;
    const reward = state.pendingBossReward;
    if (state.battleState !== "bossReward") return;

    const sourceElement = ui.bossRewardCard.querySelector(".card");
    const addedToEpicSlot = reward ? Game.addEpicCard(reward) : false;
    state.pendingBossReward = null;
    state.chapter += 1;
    const runSummary = Game.completeRun();
    state.epicPurchasedThisRun = false;
    state.battleState = "chapter";
    state.gameState = "chapter";
    state.carryShieldIntoNextBattle = false;
    if (reward) Game.showCardAcquired(reward, sourceElement);

    ui.claimBossReward.disabled = true;
    ui.claimBossReward.hidden = true;
    ui.bossRewardStatus.textContent = reward
      ? addedToEpicSlot
        ? `${reward.name}已登记为全局唯一 owned，并进入史诗槽。最大生命提升至 ${runSummary.maxHp}，神力上限提升至 ${runSummary.godPowerMax}，即将进入第 ${state.chapter} 章！`
        : `史诗槽已满或该技能已拥有，${reward.name}未重复加入。最大生命提升至 ${runSummary.maxHp}，神力上限提升至 ${runSummary.godPowerMax}，即将进入第 ${state.chapter} 章！`
      : `史诗技能已全部收集。最大生命提升至 ${runSummary.maxHp}，神力上限提升至 ${runSummary.godPowerMax}，即将进入第 ${state.chapter} 章！`;
    ui.bossVictoryPanel.hidden = true;
    Game.saveChapterProgress();
    Game.showChapterStart();
    Game.updateDisplay();
  }

  Game.combatEngine.on("playerDefeated", showGameOver);
  Game.combatEngine.on("enemyDefeated", showVictoryScreen);

  Game.getPressureLevel = getPressureLevel;
  Game.playBossEntranceCinematic = playBossEntranceCinematic;
  Game.playBossTransition = playBossTransition;
  Game.playSkeletonKingEntrance = playSkeletonKingEntrance;
  Game.showBossTitleCard = showBossTitleCard;
  Game.applyBossIdleAura = applyBossIdleAura;
  Game.playBossBattleStartEffect = playBossBattleStartEffect;
  Game.playBossDeathCinematic = playBossDeathCinematic;
  Game.playBossPhaseTransitionEffect = playBossPhaseTransitionEffect;
  Game.playSkeletonKingPhaseTransition = playSkeletonKingPhaseTransition;
  Game.playPhaseFreezeEffect = playPhaseFreezeEffect;
  Game.playArmorBreakEffect = playArmorBreakEffect;
  Game.playReformEffect = playReformEffect;
  Game.showPhaseChangeText = showPhaseChangeText;
  Game.battle = { startTurn, playCard, enemyAttack, endTurn, returnToMap, startBattle, claimBossReward };
})();
