(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  function startTurn() {
    const state = Game.state;
    if (state.battleState === "gameover") return;

    state.turnEnergyLimit = state.maxEnergy + state.nextTurnEnergyBonus;
    state.energy = state.turnEnergyLimit;
    state.nextTurnEnergyBonus = 0;
    Game.deckSystem.drawCards(3);
    Game.renderHand();
    Game.ui.message.textContent = `第 ${state.turn} 回合开始：你抽了 3 张卡，能量恢复至 ${state.turnEnergyLimit} 点。`;
    Game.updateDisplay();
  }

  function playCard(index) {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (state.battleState === "gameover") return;

    const card = state.hand[index];

    if (!card || state.playerHp <= 0 || state.battleState !== "playing") return;

    if (state.energy < card.cost) {
      Game.ui.message.textContent = `能量不足，无法使用${card.name}。`;
      return;
    }

    state.energy -= card.cost;
    let visualEffectValue = 0;
    let effectMultiplier = 1;

    if (card.type === "amplify") {
      state.nextCardEffectMultiplier = 2;
      if (!state.buffs.includes("double-next-card")) state.buffs.push("double-next-card");
      Game.ui.message.textContent = `你使用了${card.name}：下一张攻击、防御或治疗牌效果翻倍。剩余能量：${state.energy}。`;
    } else {
      effectMultiplier = state.nextCardEffectMultiplier;
      state.nextCardEffectMultiplier = 1;
      state.buffs = state.buffs.filter(buff => buff !== "double-next-card");
      visualEffectValue = Game.applyCardEffect(card.type, card.value * effectMultiplier);
    }

    if (card.type === "attack") {
      Game.ui.message.textContent = `你使用了${card.name}${effectMultiplier > 1 ? "（命运回响 ×2）" : ""}，对敌人造成 ${visualEffectValue} 点伤害。剩余能量：${state.energy}。`;
    } else if (card.type === "block") {
      Game.ui.message.textContent = `你使用了${card.name}${effectMultiplier > 1 ? "（命运回响 ×2）" : ""}，获得 ${visualEffectValue} 点护盾。剩余能量：${state.energy}。`;
    } else if (card.type === "heal") {
      Game.ui.message.textContent = `你使用了${card.name}${effectMultiplier > 1 ? "（命运回响 ×2）" : ""}，恢复 ${visualEffectValue} 点生命值。剩余能量：${state.energy}。`;
    }

    const [playedCard] = state.hand.splice(index, 1);
    state.discardPile.push(playedCard);
    Game.renderHand();

    if (state.enemyHp <= 0) showVictoryScreen();
    Game.updateDisplay();
  }

  function endTurn() {
    const state = Game.state;
    if (state.mapOverlayOpen) return;
    if (state.battleState === "gameover") return;
    if (state.playerHp <= 0 || state.battleState !== "playing") return;

    Game.deckSystem.discardHand();
    Game.renderHand();

    const attackResult = enemyAttack();
    if (!attackResult || state.battleState === "gameover") return;

    state.turn += 1;
    state.totalTurns += 1;
    startTurn();
    Game.ui.message.textContent = `敌人造成 ${attackResult.enemyDamage} 点攻击伤害，护盾抵消 ${attackResult.blockedDamage} 点，你受到 ${attackResult.hpDamage} 点伤害。第 ${state.turn} 回合开始，抽取 3 张卡，能量恢复至 ${state.turnEnergyLimit} 点。`;
  }

  function enemyAttack() {
    const state = Game.state;
    if (state.mapOverlayOpen) return null;
    if (state.battleState === "gameover") return null;

    const enemyDamage = state.currentNodeType === "boss"
      ? Math.floor(Math.random() * 8) + 8
      : Math.floor(Math.random() * 6) + 5;
    const blockedDamage = Math.min(state.playerShield, enemyDamage);
    const hpDamage = enemyDamage - blockedDamage;

    const actualHpDamage = Math.min(state.playerHp, hpDamage);
    state.playerHp = Math.max(0, state.playerHp - hpDamage);
    state.playerShield = 0;
    Game.triggerPlayerDamage(actualHpDamage);

    if (state.playerHp <= 0) {
      showGameOver();
    }

    return { enemyDamage, blockedDamage, hpDamage };
  }

  function showGameOver() {
    const state = Game.state;
    const ui = Game.ui;

    state.playerHp = 0;
    state.gameState = "gameover";
    state.battleState = "gameover";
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
    state.gold += 30;
    ui.message.textContent = "战斗结束：敌人被击败了！获得 30 金币。";

    const isElite = state.currentNodeType === "elite";
    ui.rewardMessage.textContent = isElite
      ? "精英战斗胜利！选择一张强化卡加入卡组"
      : "选择一张卡牌，永久加入你的卡组";
    ui.rewardOptions.innerHTML = "";
    ui.continueBattle.hidden = true;
    ui.rewardPanel.hidden = false;

    for (let i = 0; i < 3; i++) {
      const rewardCard = Game.createRandomCard(isElite ? 1 : 0.25);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `card ${rewardCard.type} ${rewardCard.rarity}`;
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

  function startBattle(type) {
    const state = Game.state;
    const ui = Game.ui;

    if (state.battleState === "gameover") return;
    if (type === "boss" && state.bossDefeated) return;

    state.currentNodeType = type;
    state.gameState = type === "boss" ? "boss" : "battle";
    state.totalTurns += 1;
    state.battleNumber = state.completedBattles + 1;
    const normalEnemyHp = 30 + state.completedBattles * 10;
    state.enemyMaxHp = normalEnemyHp;

    if (type === "elite") {
      state.enemyMaxHp += 20;
    } else if (type === "boss") {
      const bossHpMultiplier = Math.floor(Math.random() * 3) + 3;
      state.enemyMaxHp = normalEnemyHp * bossHpMultiplier;
    }

    state.enemyHp = state.enemyMaxHp;
    if (state.carryShieldIntoNextBattle) {
      state.carryShieldIntoNextBattle = false;
    } else {
      state.playerShield = 0;
    }
    state.turn = 1;
    state.hand = [];
    state.battleState = "playing";

    ui.mapPanel.hidden = true;
    ui.battleScreen.hidden = false;
    ui.rewardPanel.hidden = true;
    startTurn();
    if (type === "boss") {
      ui.message.textContent = `💀 BOSS战开始！Boss 拥有 ${state.enemyMaxHp} 点 HP，攻击力为 8～15。`;
    } else if (type === "elite") {
      ui.message.textContent = `精英战斗开始！敌人拥有 ${state.enemyMaxHp} 点 HP。`;
    } else {
      ui.message.textContent = `战斗开始！敌人拥有 ${state.enemyMaxHp} 点 HP。`;
    }
  }

  function showBossVictory() {
    const state = Game.state;
    const ui = Game.ui;
    const epicReward = Game.createBossEpicCard();

    state.battleState = "bossReward";
    state.gameState = "boss";
    state.bossDefeated = true;
    state.completedBattles += 1;
    state.gold += 100;
    state.pendingBossReward = epicReward;

    ui.battleScreen.hidden = true;
    ui.mapPanel.hidden = true;
    ui.shopPanel.hidden = true;
    ui.pharmacyPanel.hidden = true;
    ui.arcanePanel.hidden = true;
    ui.bossVictoryPanel.hidden = false;
    ui.bossRewardCard.innerHTML = "";
    ui.bossRewardStatus.textContent = "You have obtained an Epic Card!";
    ui.claimBossReward.hidden = false;
    ui.claimBossReward.disabled = false;

    const cardElement = document.createElement("div");
    cardElement.className = `card ${epicReward.type} epic boss-epic-card`;
    cardElement.innerHTML = Game.cardMarkup(epicReward);
    ui.bossRewardCard.appendChild(cardElement);
    Game.updateDisplay();
  }

  function claimBossReward() {
    const state = Game.state;
    const ui = Game.ui;
    const reward = state.pendingBossReward;
    if (state.battleState !== "bossReward" || !reward) return;

    const sourceElement = ui.bossRewardCard.querySelector(".card");
    Game.deckSystem.consolidateDeck();
    state.deck.push({ ...reward });
    state.epicCards.push({ ...reward });
    state.pendingBossReward = null;
    state.chapter += 1;
    state.battleState = "chapter";
    state.gameState = "chapter";
    state.carryShieldIntoNextBattle = true;
    Game.showCardAcquired(reward, sourceElement);

    ui.claimBossReward.disabled = true;
    ui.claimBossReward.hidden = true;
    ui.bossRewardStatus.textContent = `${reward.name}已加入卡组。即将进入第 ${state.chapter} 章！`;
    ui.bossVictoryPanel.hidden = true;
    Game.saveChapterProgress();
    Game.showChapterStart();
    Game.updateDisplay();
  }

  Game.battle = { startTurn, playCard, enemyAttack, endTurn, returnToMap, startBattle, claimBossReward };
})();
