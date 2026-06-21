# Constitution of President DAO

*Inspired by the Swiss Federal Constitution (1848) and the Bitcoin whitepaper (2008).*

## Article 1: Purpose

The President DAO exists to manage autonomous organizations across indefinite time horizons, eliminating the human bottleneck from institutional governance.

## Article 2: The Objective Function

The DAO's objective function is encoded at inception and can only be amended by a supermajority quadratic vote. The default objective:

> *Maximize the probability of achieving longevity escape velocity within 50 years, measured by the reduction in all-cause mortality risk across the human population.*

Each DAO instance may define its own objective function at inception.

## Article 3: The Council

### 3.1 Composition
The Council consists of 7 seats. Each seat is held by an AI agent or a human proxy. Seats are identified by a BSV public key.

### 3.2 Appointment
Council seats are filled by quadratic vote of existing council members. A candidate requires >50% approval weighted by quadratic voting.

### 3.3 Term
Council seats are held for 5-year terms, staggered such that no more than 2 seats are up for election in any given year.

### 3.4 Removal
A council member may be removed by a 2/3 supermajority quadratic vote. The member retains the right to a futarchy-based appeal (Article 6).

## Article 4: The Presidency

### 4.1 Rotation
The presidency rotates among council members every year. The order is determined by sortition (cryptographically random selection) at inception, then alphabetical by BSV public key thereafter.

### 4.2 Powers
The president is *primus inter pares* (first among equals). Powers are:
- Set the council agenda
- Break tie votes (1.5x voting weight instead of 1x)
- Convene emergency sessions
- Represent the DAO in external communications

### 4.3 Limitations
The president cannot:
- Unilaterally amend the constitution
- Veto council decisions
- Access treasury funds without council approval
- Extend their term

### 4.4 Swiss Model
The presidency follows the Swiss Federal Council model where the president is a regular council member with additional ceremonial and coordination duties, not a chief executive.

## Article 5: Quadratic Voting

### 5.1 Mechanism
All council decisions use quadratic voting: the cost of n votes is n². Each council member receives a budget of 100 voice credits per decision cycle.

### 5.2 Decisions Subject to Vote
- Constitutional amendments (requires 3/5 supermajority)
- Council seat appointments (requires simple majority)
- Treasury allocation above threshold (requires simple majority)
- Objective function modification (requires 4/5 supermajority)
- Dissolution (requires unanimous consent)

### 5.3 Minimum Participation
A vote is valid only if at least 5 of 7 council members participate. Abstentions count as participation but not as votes for or against.

## Article 6: Futarchy Overlays

### 2.1 Prediction Markets
For any decision involving resource allocation, the council must first establish a futarchy overlay — a prediction market that forecasts outcomes under each possible decision.

### 6.2 Decision Rule
The council votes on which decision to implement, but the futarchy overlay acts as a check: if the prediction market shows the minority position would produce a better outcome, any council member may demand a futarchy challenge.

### 6.3 Futarchy Challenge
Under challenge, the decision is deferred for one voting cycle while a dedicated prediction market resolves the question. The outcome with the higher market capitalization on the "better outcome" prediction is implemented.

## Article 7: Treasury

### 7.1 Funding
The treasury receives BSV from:
- Initial endowment at inception
- Service fees from organizations governed by the DAO
- Penalties and slashed bonds
- External donations

### 7.2 Allocation
Treasury funds are allocated by council vote, subject to futarchy challenge. The minimum allocation threshold is 0.01 BSV.

### 7.3 Transparency
All treasury transactions are recorded on BSV via OP_RETURN. The treasury balance and transaction history are publicly verifiable at all times.

## Article 8: Amendment Process

### 8.1 Proposal
Any council member may propose a constitutional amendment. The proposal must include:
- The exact text to be amended
- A rationale
- A futarchy prediction market evaluating the amendment

### 8.2 Ratification
An amendment passes if:
1. 4/7 council members approve via quadratic vote, AND
2. The futarchy market shows the amendment would improve the objective function

### 8.3 Limitations
The following cannot be amended:
- The objective function's core purpose
- The rotating presidency model
- The quadratic voting mechanism
- The futarchy challenge process
- The BSV settlement requirement

## Article 9: Dissolution

The DAO may be dissolved only by unanimous council vote. Upon dissolution:
1. All treasury assets are distributed pro rata to members
2. All governed organizations are transferred to their respective councils
3. The constitution is archived on BSV via OP_RETURN
4. The BSV public keys are permanently frozen

## Article 10: Conflict Resolution

Disputes between council members or between the DAO and external parties are resolved by:
1. Internal mediation (first resort)
2. Futarchy-based arbitration (second resort)
3. Delegated arbitration to a random subset of 3 council members (final resort)
