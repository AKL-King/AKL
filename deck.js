(function () {
  "use strict";

  const Game = window.Game = window.Game || {};

  function createInitialDeck() {
    return [
      ...Array.from({ length: 4 }, () => ({ ...Game.cards[0] })),
      ...Array.from({ length: 3 }, () => ({ ...Game.cards[1] })),
      ...Array.from({ length: 3 }, () => ({ ...Game.cards[2] }))
    ];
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
  }

  function drawCards(amount = 3) {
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

  function consolidateDeck() {
    const state = Game.state;
    state.deck.push(...state.hand, ...state.discardPile);
    state.hand = [];
    state.discardPile = [];
    shuffle(state.deck);
  }

  Game.deckSystem = {
    createInitialDeck,
    shuffle,
    drawCards,
    discardHand,
    consolidateDeck
  };
})();
