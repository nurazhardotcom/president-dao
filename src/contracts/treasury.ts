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

export class Treasury extends SmartContract {
    @prop()
    council: FixedArray<PubKey, 7>

    @prop()
    minApprovals: bigint

    @prop()
    dailyLimit: bigint // in satoshis

    constructor(council: FixedArray<PubKey, 7>, minApprovals: bigint, dailyLimit: bigint) {
        super(...arguments)
        this.council = council
        this.minApprovals = minApprovals
        this.dailyLimit = dailyLimit
    }

    @method()
    public spend(
        signatures: FixedArray<Sig, 7>,
        membersSigned: FixedArray<boolean, 7>,
        amount: bigint,
        recipientOutput: ByteString
    ) {
        let approvalCount = 0n

        // Verify who signed
        for (let i = 0; i < 7; i++) {
            if (membersSigned[i]) {
                assert(this.checkSig(signatures[i], this.council[i]), `signature verify failed for council member ${i}`)
                approvalCount += 1n
            }
        }

        // Verify minApprovals met (e.g. 4 of 7 minimum)
        assert(approvalCount >= this.minApprovals, 'insufficient approvals')

        // Verify amount doesn't exceed daily limit
        assert(amount <= this.dailyLimit, 'amount exceeds daily limit')

        // Enforce the spending outputs: recipientOutput + changeOutput
        const outputs = recipientOutput + this.buildChangeOutput()
        assert(hash256(outputs) == this.ctx.hashOutputs, 'outputs mismatch')
    }

    @method()
    public deposit() {
        // Preserves the Treasury contract state in a stateless manner by building an output with the same locking script
        const stateOutput = Utils.buildOutput(this.ctx.utxo.script, this.ctx.utxo.value)
        const outputs = stateOutput + this.buildChangeOutput()
        assert(hash256(outputs) == this.ctx.hashOutputs, 'outputs mismatch')
    }
}
