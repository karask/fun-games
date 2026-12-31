// Things a slime can work: cracked rock, plates that hold gates open, the
// piece of itself it can leave on a plate, and columns of rising wind.
const T = 32;
const CRACKED = 8, GATE = 10;
const LEAVE = 18;            // ticks of squeezing before a piece stays behind
export const PIECE_TIME = 600; // ticks until the piece comes back
const LINGER = 14;           // ticks a gate stays up after its plate is let go

const key = (col, row) => `${col},${row}`;

export class Gadgets {
    constructor({ plates = [], gates = [], winds = [] } = {}) {
        this.plates = plates.map(p => ({ ...p, down: false }));
        this.gates = gates.map(g => ({ ...g, open: Boolean(g.bridge), linger: 0 }));
        this.winds = winds;
        this.gateAt = new Map();
        this.gates.forEach(g => { for (let i = 0; i < g.h; i++) for (let j = 0; j < (g.w || 1); j++) this.gateAt.set(key(g.col + j, g.row + i), g); });
        this.broken = new Set();
        this.pieces = [null, null]; // one per player: { plate, left }
        this.squeezed = [0, 0];
        this.held = []; // gate ids held open by a test's imaginary partner
    }

    // Broken rock stays broken; pieces come home.
    recall() { this.pieces = [null, null]; this.squeezed = [0, 0]; }

    solid(col, row, tile) {
        if (tile === CRACKED) return !this.broken.has(key(col, row));
        if (tile === GATE) return !this.gateAt.get(key(col, row))?.open;
        return true;
    }

    break(col, row) { this.broken.add(key(col, row)); }

    plateUnder(player) {
        if (!player.alive || !player.grounded) return -1;
        return this.plates.findIndex(p => Math.abs(player.bottom - p.row * T) < 2 &&
            player.centerX > p.col * T - 4 && player.centerX < (p.col + p.w) * T + 4);
    }

    // Returns what happened, so the game can show it: 'left' or 'back' per player.
    step(players) {
        const news = [];
        const on = players.map(player => this.plateUnder(player));
        players.forEach((player, i) => {
            const piece = this.pieces[i];
            if (piece && (--piece.left <= 0 || !player.alive)) { this.pieces[i] = null; news.push({ player: i, what: 'back', plate: piece.plate }); }
            this.squeezed[i] = on[i] >= 0 && player.height < 26 ? this.squeezed[i] + 1 : 0;
            // A big plate only answers to a whole slime.
            if (this.squeezed[i] === LEAVE && !this.plates[on[i]].whole) {
                this.pieces[i] = { plate: on[i], left: PIECE_TIME };
                news.push({ player: i, what: 'left', plate: on[i] });
            }
        });
        this.plates.forEach((plate, n) => { plate.down = on.includes(n) || this.pieces.some(piece => piece?.plate === n); });
        for (const gate of this.gates) {
            const held = this.held.includes(gate.id) || this.plates.some(plate => plate.id === gate.id && plate.down);
            gate.linger = held ? LINGER : Math.max(0, gate.linger - 1);
            // A bridge is the other way round: solid while its plate is held.
            if (gate.bridge) { gate.open = !gate.linger; continue; }
            // A gate never closes on a slime.
            gate.open = gate.linger > 0 || (gate.open && players.some(p => p.alive && p.x < (gate.col + 1) * T &&
                p.x + p.width > gate.col * T && p.y < (gate.row + gate.h) * T && p.bottom > gate.row * T));
        }
        return news;
    }

    windAt(x, y) {
        return this.winds.find(w => x > w.col * T && x < (w.col + w.w) * T && y > w.row * T && y < (w.row + w.h) * T);
    }

    save() {
        return JSON.stringify([[...this.broken], this.pieces, this.squeezed, this.plates.map(p => p.down), this.gates.map(g => [g.open, g.linger])]);
    }
    load(text) {
        const [broken, pieces, squeezed, plates, gates] = JSON.parse(text);
        this.broken = new Set(broken);
        this.pieces = pieces;
        this.squeezed = squeezed;
        plates.forEach((down, i) => { this.plates[i].down = down; });
        gates.forEach(([open, linger], i) => { this.gates[i].open = open; this.gates[i].linger = linger; });
    }
}
