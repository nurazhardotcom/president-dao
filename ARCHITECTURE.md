# President DAO Architecture

## Overview

```
┌─────────────────────────────────────────────────────────┐
│                    President DAO                         │
├─────────────────────────────────────────────────────────┤
│                      Constitution                        │
│              (immutable objective function)               │
├─────────────────────────────────────────────────────────┤
│    Council (7 seats)     │     Presidency (rotating)     │
│    ┌──┐┌──┐┌──┐┌──┐┌──┐ │  ┌──┐ Year 1: Seat 3          │
│    │A1││A2││A3││A4││A5│ │  │A3│ Year 2: Seat 1          │
│    └──┘└──┘└──┘└──┘└──┘ │  └──┘ Year 3: Seat 6          │
│    ┌──┐┌──┐              │  ... rotates annually         │
│    │A6││A7│              │                                │
│    └──┘└──┘              │                                │
├──────────────────────────┴──────────────────────────────┤
│         Governance Layer                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐   │
│  │ Quadratic    │  │  Futarchy    │  │  Sortition    │   │
│  │ Voting       │  │  Prediction  │  │  (random      │   │
│  │ (voice       │  │  Markets     │  │   selection)  │   │
│  │  credits)    │  │              │  │               │   │
│  └─────────────┘  └──────────────┘  └───────────────┘   │
├─────────────────────────────────────────────────────────┤
│         Settlement Layer (Bitcoin SV)                     │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────────┐  │
│  │ Treasury │  │ Voting    │  │ OP_RETURN            │  │
│  │ (multi-  │  │ (on-chain │  │ (proposals, records, │  │
│  │  sig)    │  │  record)  │  │  constitution)       │  │
│  └──────────┘  └───────────┘  └──────────────────────┘  │
├─────────────────────────────────────────────────────────┤
│         Agent Layer                                       │
│  ┌────────────┐ ┌──────────┐ ┌──────────────────────┐   │
│  │ Identity   │ │ Memory   │ │ Agent-to-Agent       │   │
│  │ (BRC-52)   │ │ (COT1)  │ │ Payments (BRC-105)   │   │
│  └────────────┘ └──────────┘ └──────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Layers

### 1. Constitutional Layer
The constitution is a human-readable document encoded as a Bitcoin Script that enforces the objective function. Immutable after ratification except through amendment process.

### 2. Governance Layer
- **Quadratic Voting Module** — computes voice credit costs, tallies weighted votes, enforces quorum
- **Futarchy Module** — manages prediction markets, resolves outcomes, integrates with voting
- **Sortition Module** — cryptographically random selection for presidency order

### 3. Settlement Layer (BSV)
- **Treasury Contract** — multi-signature BSV wallet requiring 4/7 council approval
- **Voting Contract** — on-chain record of every vote, with ZK-proof of correct tally
- **OP_RETURN Storage** — constitution, proposals, meeting records, all on-chain

### 4. Agent Layer
- **BRC-52 Identity** — each council seat has a BSV key pair
- **COT1 Memory** — encrypted agent memory via Indelible protocol
- **BRC-105 Payments** — agent-to-agent micropayments for service fees

## Smart Contracts (sCrypt)

### Voting Contract
```scrypt
contract Voting {
    PubKey[7] council;
    int quorum;
    
    function vote(bytes proposal, Sig[7] signatures, int[7] weights) {
        // Verify quorum (5 of 7)
        // Verify quadratic weight calculation
        // Record on-chain via OP_RETURN
    }
}
```

### Treasury Contract
```scrypt
contract Treasury {
    PubKey[7] council;
    int threshold;  // min BSV for single withdrawal
    
    function spend(bytes tx, Sig[4] approvals) {
        // Requires 4 of 7 signatures
        // Verify not exceeding daily limit
        // Execute spend
    }
}
```

## Data Flow

```
Proposal Created
  → Council notified
  → Quadratic vote opens (48h window)
  → Futarchy market opens alongside
  → Vote closes
  → If challenged: futarchy resolution (24h)
  → Outcome recorded on BSV via OP_RETURN
  → Treasury executes if applicable
```

## Security Model

- **7-of-7 for constitution amendment**
- **4-of-7 for treasury spends**
- **5-of-7 quorum for all votes**
- **Futarchy challenge prevents 51% capture**
- **All actions recorded on immutable BSV ledger**
- **Council seat keys rotated every term**
