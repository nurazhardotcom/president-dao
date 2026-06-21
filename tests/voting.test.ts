import { expect, use } from 'chai'
import { Voting } from '../src/contracts/voting'
import { getDefaultSigner, randomPrivateKey } from './utils/txHelper'
import { PubKey, Sig, findSig, toByteString, FixedArray, bsv, MethodCallOptions, SignatureResponse } from 'scrypt-ts'
import chaiAsPromised from 'chai-as-promised'
use(chaiAsPromised)

describe('Test SmartContract `Voting`', () => {
    let councilKeys: bsv.PrivateKey[]
    let councilPubKeysHex: string[]
    let councilPubKeys: FixedArray<PubKey, 7>
    let instance: Voting

    before(async () => {
        await Voting.loadArtifact()

        councilKeys = []
        councilPubKeysHex = []
        const pubKeysList: PubKey[] = []
        for (let i = 0; i < 7; i++) {
            const [privKey, pubKey] = randomPrivateKey()
            councilKeys.push(privKey)
            councilPubKeysHex.push(pubKey.toHex())
            pubKeysList.push(PubKey(pubKey.toHex()))
        }
        councilPubKeys = pubKeysList as FixedArray<PubKey, 7>

        instance = new Voting(councilPubKeys, 5n, 100n)
        
        const signer = getDefaultSigner(councilKeys)
        await instance.connect(signer)
    })

    const buildTxBuilder = (proposalId: string) => {
        return (current: Voting, options: MethodCallOptions<Voting>) => {
            const tx = new bsv.Transaction()
            tx.from(current.utxo)
            tx.addOutput(new bsv.Transaction.Output({
                script: bsv.Script.buildSafeDataOut(Buffer.from(proposalId, 'hex')),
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

    it('should vote successfully with 5 votes.', async () => {
        await instance.deploy(1)

        const weights = [10n, 10n, 10n, 10n, 10n, 0n, 0n] as FixedArray<bigint, 7>
        const proposalId = toByteString('prop1', true)
        const votingAddresses = councilKeys.slice(0, 5).map(k => k.toAddress())

        const call = async () => {
            await instance.methods.vote(
                proposalId,
                (sigResponses: SignatureResponse[]) => {
                    const sigs = councilPubKeysHex.map((pubKeyHex, idx) => {
                        if (weights[idx] > 0n) {
                            const pk = bsv.PublicKey.fromString(pubKeyHex)
                            return findSig(sigResponses, pk)
                        } else {
                            return Sig(toByteString(''))
                        }
                    })
                    return sigs as FixedArray<Sig, 7>
                },
                weights,
                {
                    pubKeyOrAddrToSign: votingAddresses,
                    txBuilder: buildTxBuilder(proposalId)
                } as MethodCallOptions<Voting>
            )
        }
        await expect(call()).not.to.be.rejected
    })

    it('should reject with less than quorum (4 votes).', async () => {
        await instance.deploy(1)

        const weights = [10n, 10n, 10n, 10n, 0n, 0n, 0n] as FixedArray<bigint, 7>
        const proposalId = toByteString('prop2', true)
        const votingAddresses = councilKeys.slice(0, 4).map(k => k.toAddress())

        const call = async () => {
            await instance.methods.vote(
                proposalId,
                (sigResponses: SignatureResponse[]) => {
                    const sigs = councilPubKeysHex.map((pubKeyHex, idx) => {
                        if (weights[idx] > 0n) {
                            const pk = bsv.PublicKey.fromString(pubKeyHex)
                            return findSig(sigResponses, pk)
                        } else {
                            return Sig(toByteString(''))
                        }
                    })
                    return sigs as FixedArray<Sig, 7>
                },
                weights,
                {
                    pubKeyOrAddrToSign: votingAddresses,
                    txBuilder: buildTxBuilder(proposalId)
                } as MethodCallOptions<Voting>
            )
        }
        await expect(call()).to.be.rejectedWith(/quorum threshold not met/)
    })

    it('should reject if voice credit budget exceeded (> 700).', async () => {
        await instance.deploy(1)

        const weights = [25n, 10n, 10n, 10n, 10n, 0n, 0n] as FixedArray<bigint, 7>
        const proposalId = toByteString('prop3', true)
        const votingAddresses = councilKeys.slice(0, 5).map(k => k.toAddress())

        const call = async () => {
            await instance.methods.vote(
                proposalId,
                (sigResponses: SignatureResponse[]) => {
                    const sigs = councilPubKeysHex.map((pubKeyHex, idx) => {
                        if (weights[idx] > 0n) {
                            const pk = bsv.PublicKey.fromString(pubKeyHex)
                            return findSig(sigResponses, pk)
                        } else {
                            return Sig(toByteString(''))
                        }
                    })
                    return sigs as FixedArray<Sig, 7>
                },
                weights,
                {
                    pubKeyOrAddrToSign: votingAddresses,
                    txBuilder: buildTxBuilder(proposalId)
                } as MethodCallOptions<Voting>
            )
        }
        await expect(call()).to.be.rejectedWith(/voice credit budget exceeded/)
    })
})
