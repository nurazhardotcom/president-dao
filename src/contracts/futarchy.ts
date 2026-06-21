import {
    assert,
    method,
    prop,
    SmartContract,
    PubKey,
    Sig,
    ByteString,
    Utils,
    hash256,
    FixedArray
} from 'scrypt-ts'

export class FutarchyMarket extends SmartContract {
    @prop()
    oracle: PubKey

    @prop()
    questionId: ByteString

    @prop()
    resolutionBlock: bigint

    constructor(oracle: PubKey, questionId: ByteString, resolutionBlock: bigint) {
        super(...arguments)
        this.oracle = oracle
        this.questionId = questionId
        this.resolutionBlock = resolutionBlock
    }

    @method()
    public resolve(outcome: ByteString, oracleSig: Sig) {
        // Verify oracle signature
        assert(this.checkSig(oracleSig, this.oracle), 'oracle signature verify failed')

        // Resolve prediction market and emit resolution via OP_RETURN
        const opReturnScript = Utils.buildOpreturnScript(this.questionId + outcome)
        const opReturnOutput = Utils.buildOutput(opReturnScript, 0n)
        const outputs = opReturnOutput + this.buildChangeOutput()
        assert(hash256(outputs) == this.ctx.hashOutputs, 'outputs mismatch')
    }

    @method()
    public challenge(
        marketId: ByteString,
        predictions: FixedArray<ByteString, 2>, // [yesOutcome, noOutcome]
        marketCaps: FixedArray<bigint, 2>      // [yesMarketCap, noMarketCap]
    ) {
        // Enforce challenge resolution:
        // Decision with higher market cap wins.
        let resolutionData = marketId
        if (marketCaps[0] > marketCaps[1]) {
            resolutionData += predictions[0] // DECISION_PROCEEDS
        } else {
            resolutionData += predictions[1] // DECISION_BLOCKED
        }

        const opReturnScript = Utils.buildOpreturnScript(resolutionData)
        const opReturnOutput = Utils.buildOutput(opReturnScript, 0n)
        const outputs = opReturnOutput + this.buildChangeOutput()
        assert(hash256(outputs) == this.ctx.hashOutputs, 'outputs mismatch')
    }
}
