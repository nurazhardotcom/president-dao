import {
    assert,
    method,
    prop,
    SmartContract,
    PubKey,
    FixedArray,
    Sig,
    ByteString,
    Utils,
    hash256
} from 'scrypt-ts'

export class Voting extends SmartContract {
    @prop()
    council: FixedArray<PubKey, 7>

    @prop()
    quorumThreshold: bigint

    @prop()
    cycleDuration: bigint // in blocks

    constructor(council: FixedArray<PubKey, 7>, quorumThreshold: bigint, cycleDuration: bigint) {
        super(...arguments)
        this.council = council
        this.quorumThreshold = quorumThreshold
        this.cycleDuration = cycleDuration
    }

    @method()
    public vote(
        proposalId: ByteString,
        signatures: FixedArray<Sig, 7>,
        weights: FixedArray<bigint, 7>
    ) {
        let totalWeight = 0n
        let validVotes = 0n

        for (let i = 0; i < 7; i++) {
            // Check if this council member voted (weight > 0)
            if (weights[i] > 0n) {
                // Verify signature against council public key
                assert(this.checkSig(signatures[i], this.council[i]), `signature verify failed for council member ${i}`)
                validVotes += 1n
                totalWeight += weights[i] * weights[i]
            }
        }

        // Verify quorum met (e.g. 5 of 7 minimum)
        assert(validVotes >= this.quorumThreshold, 'quorum threshold not met')

        // Verify quadratic cost budget: sum(w^2) <= 700 (7 members * 100 voice credits)
        assert(totalWeight <= 700n, 'voice credit budget exceeded')

        // Enforce the spending outputs: OP_RETURN output containing proposalId + change output
        const opReturnScript = Utils.buildOpreturnScript(proposalId)
        const opReturnOutput = Utils.buildOutput(opReturnScript, 0n)
        const outputs = opReturnOutput + this.buildChangeOutput()
        assert(hash256(outputs) == this.ctx.hashOutputs, 'outputs mismatch')
    }
}
