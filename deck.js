(function () {
  "use strict";

  const Game = window.Game = window.Game || {};
  Game.baseDrawCount = 4;

  const INITIAL_BASIC_COUNTS = {
    attack: 16,
    block: 16,
    heal: 15
  };

  function createInitialDeck() {
    const deck = [];

    Object.entries(INITIAL_BASIC_COUNTS).forEach(([type, count]) => {
      for (let i = 0; i < count; i++) {
        deck.push(Game.createCard(type, "common"));
      }
    });

    deck.push(
      Game.createUpgradedCard("attack"),
      Game.createUpgradedCard("block"),
      Game.createUpgradedCard("heal")
    );

    return markCardsUnused(deck);
  }

  function markCardsUnused(cards) {
    cards.forEach(card => {
      card.combatState = "unused";
    });
    return cards;
  }

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const randomIndex = Math.floor(Math.random() * (i + 1));
      [array[i], array[randomIndex]] = [array[randomIndex], array[i]];
    }
  }

  function refillDeck() {
    const state = Game.state;

    if (state.deck.length === 0 && state.discardPile.length > 0) {
      state.deck = state.discardPile;
      state.discardPile = [];
      shuffle(state.deck);
    }

    if (state.deck.length === 0 && state.discardPile.length === 0 && state.hand.length === 0 && state.usedPile?.length > 0) {
      state.deck = markCardsUnused(state.usedPile);
      state.usedPile = [];
      state.shuffleCount = (state.shuffleCount || 0) + 1;
      state.shuffleTriggeredThisTurn = true;

      if (state.shuffleCount === 1) {
        state.turnEnergyLimit = Math.max(1, state.turnEnergyLimit - 1);
        state.energy = Math.min(state.energy, state.turnEnergyLimit);
      }

      shuffle(state.deck);
    }
  }

  function drawCards(amount = Game.baseDrawCount || 4) {
    const state = Game.state;

    for (let i = 0; i < amount; i++) {
      refillDeck();
      if (state.deck.length === 0) break;
      state.hand.push(state.deck.pop());
    }
  }

  function discardHand() {
    const state = Game.state;
    state.discardPile.push(...state.hand);
    state.hand = [];
  }

  function movePlayedCardToUsed(card) {
    const state = Game.state;
    if (!state.usedPile) state.usedPile = [];
    card.combatState = "used";
    card.combatState = "exhausted";
    state.usedPile.push(card);
  }

  function consolidateDeck() {
    const state = Game.state;
    if (!state.usedPile) state.usedPile = [];
    state.deck.push(...markCardsUnused([...state.hand, ...state.discardPile, ...state.usedPile]));
    state.hand = [];
    state.discardPile = [];
    state.usedPile = [];
    state.usedCards = state.usedPile;
    shuffle(state.deck);
  }

  Game.deckSystem = {
    createInitialDeck,
    markCardsUnused,
    shuffle,
    drawCards,
    discardHand,
    movePlayedCardToUsed,
    consolidateDeck
  };
})();
