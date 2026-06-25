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
    energy_surge: "⚡",
    amplify: "✦",
    dimensional_blade: "🗡️",
    fate_barrier: "🛡️",
    crimson_pact: "🩸",
    supreme_mana: "🌌",
    fate_crystal: "💎",
    pearl_box: "🦪",
    trample: "🐾",
    spring_flow: "🌊",
    arrogance: "👑"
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

  function createUpgradedCard(type) {
    const upgradedValues = {
      attack: 10,
      block: 8,
      heal: 7
    };
    const card = createCard(type, "common");
    card.baseName = card.name;
    card.upgradeLevel = 1;
    card.isUpgraded = true;
    card.value = upgradedValues[type] || Math.ceil(card.value * 1.6);
    card.name = `${card.baseName}+`;
    updateCardDescription(card);
    return card;
  }

  function createRandomCard(rareChance = 0.25) {
    const types = Object.keys(cardDefinitions);
    const type = types[Math.floor(Math.random() * types.length)];
    const rarity = Math.random() < rareChance ? "rare" : "common";
    return createCard(type, rarity);
  }

  function createEnergySurgeCard() {
    return {
      id: "energy_surge",
      type: "energy_surge",
      rarity: "rare",
      name: "能量涌动",
      cost: 0,
      value: 1,
      isUpgradable: false,
      unique: true,
      eliteExclusive: true,
      description: "本卡不消耗能量。下一回合能量 +1"
    };
  }

  const epicSkillDefinitions = {
    echo: {
      id: "echo",
      type: "amplify",
      name: "回响",
      description: "下一张卡效果 ×2；本回合所有卡牌不消耗能量",
      godCost: 1,
      bossExclusive: true
    },
    dimensional_blade: {
      id: "dimensional_blade",
      type: "dimensional_blade",
      name: "裂界之刃",
      description: "本回合所有攻击卡伤害 ×2",
      godCost: 1
    },
    fate_barrier: {
      id: "fate_barrier",
      type: "fate_barrier",
      name: "命运壁垒",
      description: "获得5点护甲，当前护甲值 ×2，并清除中毒",
      godCost: 1
    },
    crimson_pact: {
      id: "crimson_pact",
      type: "crimson_pact",
      name: "猩红契约",
      description: "自身获得1层流血；流血期间伤害 +3；下一次造成伤害时回复等额生命",
      godCost: 1
    },
    supreme_mana: {
      id: "supreme_mana",
      type: "supreme_mana",
      name: "无上法力",
      description: "敌方跳过下一回合行动；每场战斗最多1次",
      godCost: 1
    },
    fate_crystal: {
      id: "fate_crystal",
      type: "fate_crystal",
      name: "命运水晶",
      description: "消耗当前所有能量：4能量=50伤害+10治疗+5护甲；3能量=30伤害+10治疗；2能量=35伤害；1能量=6治疗+10护甲",
      godCost: 1
    },
    pearl_box: {
      id: "pearl_box",
      type: "pearl_box",
      name: "珍珠匣子",
      description: "下一回合优先抽攻击牌，至少尝试抽4张攻击牌；若抽到≥4张攻击牌，回复1点神力",
      godCost: 1
    },
    trample: {
      id: "trample",
      type: "trample",
      name: "践踏",
      description: "破坏双方所有护甲，并对敌人造成被破坏护甲总值的伤害。若护甲损耗<10，自己受到3点伤害；否则获得5点护甲",
      godCost: 1
    },
    spring_flow: {
      id: "spring_flow",
      type: "spring_flow",
      name: "泉流",
      description: "本回合所有治疗卡不消耗能量。每次恢复生命时，获得恢复量一半（向上取整）的护甲",
      godCost: 1
    },
    arrogance: {
      id: "arrogance",
      type: "arrogance",
      name: "狂妄",
      description: "必须作为本回合第一张卡使用。消耗全部神力，清除负面状态；本场能量-1。本回合前两张使用卡额外造成28/42伤害",
      godCost: 1
    }
  };

  function createEpicSkill(id = "echo") {
    const definition = epicSkillDefinitions[id] || epicSkillDefinitions.echo;
    return {
      ...definition,
      rarity: "epic",
      isEpicSkill: true,
      cost: definition.godCost
    };
  }

  function createRandomEpicSkill(excludedIds = []) {
    const excluded = new Set(excludedIds);
    const candidates = Object.keys(epicSkillDefinitions).filter(id => !excluded.has(id));
    const id = candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : "echo";
    return createEpicSkill(id);
  }

  function createBossEpicCard() {
    return createEpicSkill("echo");
  }

  function rarityBadge(card) {
    const rarity = rarityDefinitions[card.rarity] || rarityDefinitions.common;
    return rarity.badge ? `<span class="rarity-badge">${rarity.badge}</span>` : "";
  }

  function upgradeBadge(card) {
    return card.upgradeLevel > 0 ? `<span class="upgrade-badge">+${card.upgradeLevel}</span>` : "";
  }

  function cardClass(card) {
    const classes = ["card", card.type, card.rarity || "common"];
    if (card.isUpgraded || card.upgradeLevel > 0) classes.push("upgraded");
    if (card.bossExclusive) classes.push("boss-exclusive");
    return classes.join(" ");
  }

  function cardMarkup(card, options = {}) {
    const icon = cardIcons[card.type] || "✦";
    const costValue = Number.isFinite(card.godCost) ? card.godCost : card.cost;
    const costTitle = Number.isFinite(card.godCost) ? "神力消耗" : "能量消耗";
    const priceMarkup = Number.isFinite(options.price)
      ? `<span class="card-price">${options.price} 金币</span>`
      : "";

    return `
      <span class="card-background" aria-hidden="true"></span>
      <span class="card-frame" aria-hidden="true"></span>
      <span class="card-content">
        <span class="card-header">
          <span class="card-title">${card.name}</span>
          <span class="card-cost" title="${costTitle}">${costValue}</span>
        </span>
        ${rarityBadge(card)}
        ${upgradeBadge(card)}
        <span class="card-icon" aria-hidden="true">${icon}</span>
        <span class="card-description">${card.description}</span>
        ${priceMarkup}
      </span>
    `;
  }

  Game.rarities = rarityDefinitions;
  Game.cardDefinitions = cardDefinitions;
  Game.createCard = createCard;
  Game.createUpgradedCard = createUpgradedCard;
  Game.createRandomCard = createRandomCard;
  Game.createEnergySurgeCard = createEnergySurgeCard;
  Game.createBossEpicCard = createBossEpicCard;
  Game.createEpicSkill = createEpicSkill;
  Game.createRandomEpicSkill = createRandomEpicSkill;
  Game.epicSkillDefinitions = epicSkillDefinitions;
  Game.rarityBadge = rarityBadge;
  Game.cardClass = cardClass;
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
