import { expect, use } from 'chai'
import { FutarchyMarket } from '../src/contracts/futarchy'
import { getDefaultSigner, randomPrivateKey } from './utils/txHelper'
import { PubKey, Sig, findSig, toByteString, FixedArray, bsv, MethodCallOptions, SignatureResponse, ByteString } from 'scrypt-ts'
import chaiAsPromised from 'chai-as-promised'
use(chaiAsPromised)

describe('Test SmartContract `FutarchyMarket`', () => {
    let oracleKey: bsv.PrivateKey
    let oraclePubKey: PubKey
    let instance: FutarchyMarket
    let questionId: ByteString

    before(async () => {
        await FutarchyMarket.loadArtifact()

        const [privKey, pubKey] = randomPrivateKey()
        oracleKey = privKey
        oraclePubKey = PubKey(pubKey.toHex())

        questionId = toByteString('q1', true)
        instance = new FutarchyMarket(oraclePubKey, questionId, 1000n)
        
        const signer = getDefaultSigner(oracleKey)
        await instance.connect(signer)
    })

    const buildResolveTxBuilder = (qId: string, outcome: string) => {
        return (current: FutarchyMarket, options: MethodCallOptions<FutarchyMarket>) => {
            const tx = new bsv.Transaction()
            tx.from(current.utxo)
            const data = Buffer.concat([
                Buffer.from(qId, 'hex'),
                Buffer.from(outcome, 'hex')
            ])
            tx.addOutput(new bsv.Transaction.Output({
                script: bsv.Script.buildSafeDataOut(data),
                satoshis: 0
            }))
            if (options.changeAddress) {
                tx.change(options.changeAddress)
            }
            console.log("resolve txBuilder:", {
                inputs: tx.inputs.map(i => i.output?.satoshis),
                outputs: tx.outputs.map(o => ({ script: o.script.toHex(), satoshis: o.satoshis })),
                changeAddress: options.changeAddress?.toString()
            })
            return Promise.resolve({
                tx,
                atInputIndex: 0,
                nexts: []
            })
        }
    }

    const buildChallengeTxBuilder = (marketId: string, predictions: string[], marketCaps: bigint[]) => {
        return (current: FutarchyMarket, options: MethodCallOptions<FutarchyMarket>) => {
            const tx = new bsv.Transaction()
            tx.from(current.utxo)
            let resolutionData = Buffer.from(marketId, 'hex')
            if (marketCaps[0] > marketCaps[1]) {
                resolutionData = Buffer.concat([resolutionData, Buffer.from(predictions[0], 'hex')])
            } else {
                resolutionData = Buffer.concat([resolutionData, Buffer.from(predictions[1], 'hex')])
            }
            tx.addOutput(new bsv.Transaction.Output({
                script: bsv.Script.buildSafeDataOut(resolutionData),
                satoshis: 0
            }))
            if (options.changeAddress) {
                tx.change(options.changeAddress)
            }
            return Promise.resolve({
                tx,
                atInputIndex: 0,
                nexts: []
            })
        }
    }

    it('should resolve successfully with valid oracle signature.', async () => {
        await instance.deploy(1)

        const outcome = toByteString('yes', true)

        const call = async () => {
            await instance.methods.resolve(
                outcome,
                (sigResponses: SignatureResponse[]) => {
                    return findSig(sigResponses, bsv.PublicKey.fromString(oraclePubKey))
                },
                {
                    pubKeyOrAddrToSign: oracleKey.toAddress(),
                    txBuilder: buildResolveTxBuilder(questionId, outcome)
                } as MethodCallOptions<FutarchyMarket>
            )
        }
        await expect(call()).not.to.be.rejected
    })

    it('should reject resolution with wrong oracle signature.', async () => {
        const [wrongPrivKey] = randomPrivateKey()
        const wrongSigner = getDefaultSigner(wrongPrivKey)
        
        const wrongInstance = new FutarchyMarket(oraclePubKey, questionId, 1000n)
        await wrongInstance.connect(wrongSigner)
        await wrongInstance.deploy(1)

        const outcome = toByteString('yes', true)

        const call = async () => {
            await wrongInstance.methods.resolve(
                outcome,
                (sigResponses: SignatureResponse[]) => {
                    return findSig(sigResponses, wrongPrivKey.toPublicKey())
                },
                {
                    pubKeyOrAddrToSign: wrongPrivKey.toAddress(),
                    txBuilder: buildResolveTxBuilder(questionId, outcome)
                } as MethodCallOptions<FutarchyMarket>
            )
        }
        await expect(call()).to.be.rejectedWith(/oracle signature verify failed/)
    })

    it('should resolve challenge with higher yes market cap (DECISION_PROCEEDS).', async () => {
        await instance.deploy(1)

        const marketId = toByteString('m1', true)
        const predictions = [toByteString('_YES', true), toByteString('_NO', true)] as FixedArray<ByteString, 2>
        const marketCaps = [5000n, 2000n] as FixedArray<bigint, 2>

        const call = async () => {
            await instance.methods.challenge(
                marketId,
                predictions,
                marketCaps,
                {
                    txBuilder: buildChallengeTxBuilder(marketId, predictions, marketCaps)
                } as MethodCallOptions<FutarchyMarket>
            )
        }
        await expect(call()).not.to.be.rejected
    })

    it('should resolve challenge with higher no market cap (DECISION_BLOCKED).', async () => {
        await instance.deploy(1)

        const marketId = toByteString('m1', true)
        const predictions = [toByteString('_YES', true), toByteString('_NO', true)] as FixedArray<ByteString, 2>
        const marketCaps = [1000n, 4000n] as FixedArray<bigint, 2>

        const call = async () => {
            await instance.methods.challenge(
                marketId,
                predictions,
                marketCaps,
                {
                    txBuilder: buildChallengeTxBuilder(marketId, predictions, marketCaps)
                } as MethodCallOptions<FutarchyMarket>
            )
        }
        await expect(call()).not.to.be.rejected
    })
})
