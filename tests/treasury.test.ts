import { expect, use } from 'chai'
import { Treasury } from '../src/contracts/treasury'
import { getDefaultSigner, randomPrivateKey } from './utils/txHelper'
import { PubKey, Sig, findSig, toByteString, FixedArray, bsv, MethodCallOptions, SignatureResponse, Utils, Addr } from 'scrypt-ts'
import chaiAsPromised from 'chai-as-promised'
use(chaiAsPromised)

describe('Test SmartContract `Treasury`', () => {
    let councilKeys: bsv.PrivateKey[]
    let councilPubKeysHex: string[]
    let councilPubKeys: FixedArray<PubKey, 7>
    let instance: Treasury

    before(async () => {
        await Treasury.loadArtifact()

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

        instance = new Treasury(councilPubKeys, 4n, 10000n)
        
        const signer = getDefaultSigner(councilKeys)
        await instance.connect(signer)
    })

    const buildSpendTxBuilder = (recipientAddress: bsv.Address, amount: bigint) => {
        return (current: Treasury, options: MethodCallOptions<Treasury>) => {
            const tx = new bsv.Transaction()
            tx.from(current.utxo)
            tx.addOutput(new bsv.Transaction.Output({
                script: bsv.Script.fromAddress(recipientAddress),
                satoshis: Number(amount)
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

    it('should spend successfully with 4 approvals.', async () => {
        await instance.deploy(10000)

        const membersSigned = [true, true, true, true, false, false, false] as FixedArray<boolean, 7>
        const amount = 5000n
        const [, , publicKeyHash, recipientAddress] = randomPrivateKey()
        const recipientOutput = Utils.buildAddressOutput(Addr(publicKeyHash.toString('hex')), amount)
        const votingAddresses = councilKeys.slice(0, 4).map(k => k.toAddress())

        const call = async () => {
            await instance.methods.spend(
                (sigResponses: SignatureResponse[]) => {
                    const sigs = councilPubKeysHex.map((pubKeyHex, idx) => {
                        if (membersSigned[idx]) {
                            const pk = bsv.PublicKey.fromString(pubKeyHex)
                            return findSig(sigResponses, pk)
                        } else {
                            return Sig(toByteString(''))
                        }
                    })
                    return sigs as FixedArray<Sig, 7>
                },
                membersSigned,
                amount,
                recipientOutput,
                {
                    pubKeyOrAddrToSign: votingAddresses,
                    txBuilder: buildSpendTxBuilder(recipientAddress, amount)
                } as MethodCallOptions<Treasury>
            )
        }
        await expect(call()).not.to.be.rejected
    })

    it('should reject with less than minApprovals (3 approvals).', async () => {
        await instance.deploy(10000)

        const membersSigned = [true, true, true, false, false, false, false] as FixedArray<boolean, 7>
        const amount = 5000n
        const [, , publicKeyHash, recipientAddress] = randomPrivateKey()
        const recipientOutput = Utils.buildAddressOutput(Addr(publicKeyHash.toString('hex')), amount)
        const votingAddresses = councilKeys.slice(0, 3).map(k => k.toAddress())

        const call = async () => {
            await instance.methods.spend(
                (sigResponses: SignatureResponse[]) => {
                    const sigs = councilPubKeysHex.map((pubKeyHex, idx) => {
                        if (membersSigned[idx]) {
                            const pk = bsv.PublicKey.fromString(pubKeyHex)
                            return findSig(sigResponses, pk)
                        } else {
                            return Sig(toByteString(''))
                        }
                    })
                    return sigs as FixedArray<Sig, 7>
                },
                membersSigned,
                amount,
                recipientOutput,
                {
                    pubKeyOrAddrToSign: votingAddresses,
                    txBuilder: buildSpendTxBuilder(recipientAddress, amount)
                } as MethodCallOptions<Treasury>
            )
        }
        await expect(call()).to.be.rejectedWith(/insufficient approvals/)
    })

    it('should reject if amount exceeds dailyLimit.', async () => {
        await instance.deploy(20000)

        const membersSigned = [true, true, true, true, false, false, false] as FixedArray<boolean, 7>
        const amount = 15000n
        const [, , publicKeyHash, recipientAddress] = randomPrivateKey()
        const recipientOutput = Utils.buildAddressOutput(Addr(publicKeyHash.toString('hex')), amount)
        const votingAddresses = councilKeys.slice(0, 4).map(k => k.toAddress())

        const call = async () => {
            await instance.methods.spend(
                (sigResponses: SignatureResponse[]) => {
                    const sigs = councilPubKeysHex.map((pubKeyHex, idx) => {
                        if (membersSigned[idx]) {
                            const pk = bsv.PublicKey.fromString(pubKeyHex)
                            return findSig(sigResponses, pk)
                        } else {
                            return Sig(toByteString(''))
                        }
                    })
                    return sigs as FixedArray<Sig, 7>
                },
                membersSigned,
                amount,
                recipientOutput,
                {
                    pubKeyOrAddrToSign: votingAddresses,
                    txBuilder: buildSpendTxBuilder(recipientAddress, amount)
                } as MethodCallOptions<Treasury>
            )
        }
        await expect(call()).to.be.rejectedWith(/amount exceeds daily limit/)
    })

    it('should deposit successfully.', async () => {
        await instance.deploy(5000)

        const call = async () => {
            await instance.methods.deposit({
                txBuilder: (current: Treasury, options: MethodCallOptions<Treasury>) => {
                    const tx = new bsv.Transaction()
                    tx.from(current.utxo)
                    tx.addOutput(new bsv.Transaction.Output({
                        script: bsv.Script.fromHex(current.utxo.script),
                        satoshis: current.utxo.satoshis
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
            } as MethodCallOptions<Treasury>)
        }
        await expect(call()).not.to.be.rejected
    })
})
