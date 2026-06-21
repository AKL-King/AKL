(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  const rarityDefinitions = {
    common: { label: "普通", badge: "" },
    rare: { label: "稀有", badge: "✨ 稀有" },
    epic: { label: "史诗", badge: "✦ 史诗" }
  };

  const cardIcons = {
    attack: "⚔️",
    block: "🛡️",
    heal: "🧪",
    amplify: "✦"
  };

  const cardDefinitions = {
    attack: {
      cost: 1,
      common: { name: "挥砍", minValue: 6, maxValue: 6 },
      rare: { name: "命运斩击", minValue: 10, maxValue: 14 }
    },
    block: {
      cost: 1,
      common: { name: "防御", minValue: 5, maxValue: 5 },
      rare: { name: "星辉壁垒", minValue: 8, maxValue: 12 }
    },
    heal: {
      cost: 2,
      common: { name: "治疗", minValue: 4, maxValue: 4 },
      rare: { name: "生命奇迹", minValue: 7, maxValue: 10 }
    }
  };

  function randomValue(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function createDescription(type, value) {
    if (type === "attack") return `对敌人造成 ${value} 点伤害`;
    if (type === "block") return `获得 ${value} 点护盾`;
    return `恢复 ${value} 点生命值`;
  }

  function updateCardDescription(card) {
    card.description = createDescription(card.type, card.value);
    return card.description;
  }

  function createCard(type, rarity = "common") {
    const typeDefinition = cardDefinitions[type];
    const rarityDefinition = typeDefinition[rarity];

    if (!rarityDefinitions[rarity] || !rarityDefinition) {
      throw new Error(`未定义的卡牌稀有度：${rarity}`);
    }

    const value = randomValue(rarityDefinition.minValue, rarityDefinition.maxValue);

    return {
      type,
      rarity,
      name: rarityDefinition.name,
      cost: typeDefinition.cost,
      value,
      description: createDescription(type, value)
    };
  }

  function createRandomCard(rareChance = 0.25) {
    const types = Object.keys(cardDefinitions);
    const type = types[Math.floor(Math.random() * types.length)];
    const rarity = Math.random() < rareChance ? "rare" : "common";
    return createCard(type, rarity);
  }

  function createBossEpicCard() {
    return {
      type: "amplify",
      rarity: "epic",
      bossExclusive: true,
      name: "命运回响",
      cost: 1,
      description: "下一张攻击、防御或治疗牌的效果 ×2"
    };
  }

  function rarityBadge(card) {
    const rarity = rarityDefinitions[card.rarity] || rarityDefinitions.common;
    return rarity.badge ? `<span class="rarity-badge">${rarity.badge}</span>` : "";
  }

  function cardMarkup(card, options = {}) {
    const icon = cardIcons[card.type] || "✦";
    const priceMarkup = Number.isFinite(options.price)
      ? `<span class="card-price">${options.price} 金币</span>`
      : "";

    return `
      <span class="card-background" aria-hidden="true"></span>
      <span class="card-frame" aria-hidden="true"></span>
      <span class="card-content">
        <span class="card-header">
          <span class="card-title">${card.name}</span>
          <span class="card-cost" title="能量消耗">${card.cost}</span>
        </span>
        ${rarityBadge(card)}
        <span class="card-icon" aria-hidden="true">${icon}</span>
        <span class="card-description">${card.description}</span>
        ${priceMarkup}
      </span>
    `;
  }

  Game.rarities = rarityDefinitions;
  Game.cardDefinitions = cardDefinitions;
  Game.createCard = createCard;
  Game.createRandomCard = createRandomCard;
  Game.createBossEpicCard = createBossEpicCard;
  Game.rarityBadge = rarityBadge;
  Game.cardIcons = cardIcons;
  Game.cardMarkup = cardMarkup;
  Game.updateCardDescription = updateCardDescription;

  // 初始卡组使用的三种普通卡模板。
  Game.cards = [
    createCard("attack", "common"),
    createCard("block", "common"),
    createCard("heal", "common")
  ];
})();
