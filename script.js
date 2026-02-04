class Card {
    constructor(suit, rank) {
        this.suit = suit;
        this.rank = rank;
        this.value = this.calculateValue(rank);
        this.id = `${suit.toLowerCase()}_${rank}`;
        this.imagePath = `playing-cards/${suit.toLowerCase()}/${suit.toLowerCase()}_${rank}.png`;
    }

    calculateValue(rank) {
        if (rank === 'A') return 1;
        if (['J', 'Q', 'K'].includes(rank)) return 0;
        return parseInt(rank);
    }
}

class Deck {
    constructor() {
        this.cards = [];
        this.createDeck();
        this.shuffle();
    }

    createDeck() {
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

        this.cards = [];
        for (let suit of suits) {
            for (let rank of ranks) {
                this.cards.push(new Card(suit, rank));
            }
        }
    }

    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    draw() {
        return this.cards.pop();
    }

    reset() {
        this.createDeck();
        this.shuffle();
    }
}

class Player {
    constructor(name, isDealer = false, id = null) {
        this.name = name;
        this.hand = [];
        this.isDealer = isDealer;
        this.id = id;
    }

    addCard(card) {
        this.hand.push(card);
    }

    calculateScore() {
        const sum = this.hand.reduce((total, card) => total + card.value, 0);
        return sum % 10;
    }

    clearHand() {
        this.hand = [];
    }

    canDraw() {
        return this.hand.length < 3;
    }
}

class Game {
    constructor() {
        this.deck = new Deck();
        this.players = [];
        this.dealer = new Player('Dealer', true, 'dealer');
        this.gamePhase = 'setup';
        this.winner = null;
        this.currentPlayerIndex = 0;

        this.initializeGlobalEventListeners();
    }

    initializeGlobalEventListeners() {
        document.getElementById('draw-btn').addEventListener('click', () => this.playerHit());
        document.getElementById('stand-btn').addEventListener('click', () => this.playerStand());
        document.getElementById('new-game-btn').addEventListener('click', () => {
            document.getElementById('setup-screen').classList.remove('hidden');
        });
    }

    startGame(numPlayers) {
        if (numPlayers < 1 || numPlayers > 3) return;

        document.getElementById('setup-screen').classList.add('hidden');

        this.players = [];
        for (let i = 1; i <= numPlayers; i++) {
            this.players.push(new Player(`Player ${i}`, false, `player-${i}`));
        }

        this.generatePlayerUI();

        this.startNewGameRound();
    }

    generatePlayerUI() {
        const container = document.getElementById('players-container');
        container.innerHTML = '';

        this.players.forEach(player => {
            const playerDiv = document.createElement('div');
            playerDiv.className = 'player-area';
            playerDiv.id = `${player.id}-area`;
            playerDiv.innerHTML = `
                <div class="player-info">
                    <h2>${player.name}</h2>
                    <div class="score-display">
                        <span class="score-label">Score:</span>
                        <span id="${player.id}-score" class="score-value">0</span>
                    </div>
                </div>
                <div id="${player.id}-result" class="result-message"></div>
                <div id="${player.id}-cards" class="card-container"></div>
            `;
            container.appendChild(playerDiv);
        });
    }

    startNewGameRound() {
        const shuffleElement = document.getElementById('deck-shuffle');
        shuffleElement.classList.remove('hidden');

        this.deck.reset();
        this.dealer.clearHand();
        this.players.forEach(p => p.clearHand());

        this.gamePhase = 'playing';
        this.winner = null;
        this.currentPlayerIndex = 0;

        this.playerFlippedCounts = new Array(this.players.length).fill(0);
        this.playerFlippedIndices = this.players.map(() => []);
        this.dealerCardsFlipped = 0;
        this.dealerFlippedCardIndices = [];

        document.querySelector('.dealer-area').classList.remove('winner-glow');
        document.querySelectorAll('.player-area').forEach(el => {
            el.classList.remove('winner-glow', 'active-turn');
            const resultEl = el.querySelector('.result-message');
            if (resultEl) resultEl.textContent = '';
        });

        this.updateStatus("Shuffling deck...");

        setTimeout(() => {
            shuffleElement.classList.add('hidden');
            this.dealInitialCards();
            this.updateUI();

            this.updateActivePlayer();
            this.updateStatus(`${this.getCurrentPlayer().name}: Click cards to flip!`);

            this.updateControlsState();
        }, 2000);
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayerIndex];
    }

    updateActivePlayer() {
        document.querySelectorAll('.player-area').forEach(el => el.classList.remove('active-turn'));

        if (this.gamePhase === 'playing' && this.currentPlayerIndex < this.players.length) {
            const p = this.getCurrentPlayer();
            document.getElementById(`${p.id}-area`).classList.add('active-turn');
        }
    }

    dealInitialCards() {
        for (let i = 0; i < 2; i++) {
            this.players.forEach(p => p.addCard(this.deck.draw()));
            this.dealer.addCard(this.deck.draw());
        }
    }

    playerHit() {
        if (this.gamePhase !== 'playing') return;
        const player = this.getCurrentPlayer();
        if (!player.canDraw()) return;

        player.addCard(this.deck.draw());

        this.updateUI();
        this.updateStatus(`${player.name} drew a card! Flip it!`);
        this.updateControlsState();
    }

    playerStand() {
        if (this.gamePhase !== 'playing') return;

        this.currentPlayerIndex++;

        if (this.currentPlayerIndex >= this.players.length) {
            this.updateActivePlayer();
            document.getElementById('draw-btn').disabled = true;
            document.getElementById('stand-btn').disabled = true;
            this.updateStatus("Dealer's turn...");
            setTimeout(() => this.dealerTurn(), 1000);
        } else {
            this.updateActivePlayer();
            this.updateUI();
            this.updateStatus(`${this.getCurrentPlayer().name}'s Turn! Click cards to flip.`);
            this.updateControlsState();
        }
    }

    updateControlsState() {
        if (this.currentPlayerIndex >= this.players.length) {
            document.getElementById('draw-btn').disabled = true;
            document.getElementById('stand-btn').disabled = true;
            return;
        }

        const player = this.getCurrentPlayer();
        const flippedCount = this.playerFlippedCounts[this.currentPlayerIndex];
        const totalCards = player.hand.length;

        if (flippedCount < totalCards) {
            document.getElementById('draw-btn').disabled = true;
            document.getElementById('stand-btn').disabled = true;
        } else {
            document.getElementById('draw-btn').disabled = !player.canDraw();
            document.getElementById('stand-btn').disabled = false;
        }
    }

    dealerTurn() {
        const dealerScore = this.dealer.calculateScore();

        if (dealerScore < 6 && this.dealer.canDraw()) {
            this.dealer.addCard(this.deck.draw());
            this.updateUI();

            setTimeout(() => {
                const dealerCards = document.getElementById('dealer-cards');
                const newCard = dealerCards.querySelectorAll('.card')[2];
                if (newCard) {
                    newCard.classList.add('flipped');
                    this.dealerFlippedCardIndices.push(2);
                }
            }, 500);

            setTimeout(() => {
                this.determineWinners();
            }, 1500);
        } else {
            this.determineWinners();
        }
    }

    determineWinners() {
        this.gamePhase = 'finished';

        const dealerScore = this.dealer.calculateScore();

        const dealerCardsContainer = document.getElementById('dealer-cards');
        const dealerCards = dealerCardsContainer.querySelectorAll('.card');

        dealerCards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.add('flipped');
            }, index * 200);
        });

        const hiddenCard = dealerCardsContainer.querySelector('.card.hidden');
        if (hiddenCard) {
            hiddenCard.classList.remove('hidden');
            setTimeout(() => {
                hiddenCard.classList.add('flipped');
            }, 100);
        }

        setTimeout(() => {
            document.getElementById('dealer-score').textContent = dealerScore;

            const results = [];

            this.players.forEach(player => {
                const playerScore = player.calculateScore();
                const playerArea = document.getElementById(`${player.id}-area`);
                const resultDiv = document.getElementById(`${player.id}-result`);

                let outcome = "";
                let message = "";

                if (playerScore === 9 && dealerScore !== 9) {
                    outcome = "WIN";
                    message = "LUCKY 9!";
                    playerArea.classList.add('winner-glow');
                } else if (dealerScore === 9 && playerScore !== 9) {
                    outcome = "LOSE";
                    message = "Dealer Lucky 9";
                } else if (playerScore > dealerScore) {
                    outcome = "WIN";
                    message = `${playerScore}`;
                    playerArea.classList.add('winner-glow');
                } else if (dealerScore > playerScore) {
                    outcome = "LOSE";
                    message = `${dealerScore}`;
                } else {
                    outcome = "TIE";
                    message = "Push";
                    playerArea.classList.add('winner-glow');
                }

                resultDiv.innerHTML = `<span style="font-weight:bold; color: ${outcome === 'LOSE' ? '#ff6b6b' : '#d4af37'}">${outcome}</span> - ${message}`;
                results.push(`${player.name}: ${outcome}`);
            });

            this.updateStatus(results.join(" | "));

        }, 700);
    }

    updateStatus(message) {
        document.getElementById('status-message').textContent = message;
    }

    updateUI() {
        const hideFirstCard = this.gamePhase === 'playing';
        this.renderCards('dealer-cards', this.dealer.hand, hideFirstCard, true);

        if (this.gamePhase === 'finished') {
            document.getElementById('dealer-score').textContent = this.dealer.calculateScore();
        } else {
            document.getElementById('dealer-score').textContent = '?';
        }

        this.players.forEach((player, pIndex) => {
            this.renderCards(`${player.id}-cards`, player.hand, false, false, pIndex);
        });
    }

    renderCards(containerId, cards, hideFirstCard, isDealer, playerIndex = -1) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        cards.forEach((card, index) => {
            const cardElement = document.createElement('div');
            cardElement.className = 'card';
            cardElement.dataset.cardIndex = index;

            const cardInner = document.createElement('div');
            cardInner.className = 'card-inner';

            const cardFront = document.createElement('div');
            cardFront.className = 'card-front';
            const frontImage = document.createElement('img');
            frontImage.src = card.imagePath;
            frontImage.alt = `${card.rank} of ${card.suit}`;
            cardFront.appendChild(frontImage);

            const cardBack = document.createElement('div');
            cardBack.className = 'card-back';
            const backImage = document.createElement('img');
            backImage.src = 'playing-cards/card-back.png';
            backImage.alt = 'Card back';
            cardBack.appendChild(backImage);

            cardInner.appendChild(cardFront);
            cardInner.appendChild(cardBack);
            cardElement.appendChild(cardInner);

            if (isDealer) {
                const alreadyFlipped = this.dealerFlippedCardIndices.includes(index);
                const gameFinished = this.gamePhase === 'finished';

                if (alreadyFlipped || gameFinished) {
                    cardElement.classList.add('flipped');
                }
                if (hideFirstCard && index === 0) {
                    cardElement.classList.add('hidden');
                }
            } else {
                const flippedIndices = this.playerFlippedIndices[playerIndex];
                const alreadyFlipped = flippedIndices.includes(index);

                if (alreadyFlipped) {
                    cardElement.classList.add('flipped');
                } else {
                    const isCurrentPlayer = (playerIndex === this.currentPlayerIndex);

                    if (isCurrentPlayer && this.gamePhase === 'playing') {
                        cardElement.style.cursor = 'pointer';
                        cardElement.classList.add('clickable');
                        cardElement.addEventListener('click', () => {
                            if (!cardElement.classList.contains('flipped')) {
                                cardElement.classList.add('flipped');
                                cardElement.classList.remove('clickable');

                                this.playerFlippedCounts[playerIndex]++;
                                this.playerFlippedIndices[playerIndex].push(index);

                                const p = this.players[playerIndex];
                                const revealedScore = this.playerFlippedIndices[playerIndex].reduce((sum, idx) => sum + p.hand[idx].value, 0) % 10;
                                document.getElementById(`${p.id}-score`).textContent = revealedScore;

                                this.updateControlsState();
                            }
                        });
                    }
                }
            }
            container.appendChild(cardElement);
        });
    }
}

let game;

document.addEventListener('DOMContentLoaded', () => {
    game = new Game();
});
