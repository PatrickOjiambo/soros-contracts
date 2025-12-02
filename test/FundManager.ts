import {
    time,
    loadFixture,
} from "@nomicfoundation/hardhat-toolbox-viem/network-helpers";
import { expect } from "chai";
import hre from "hardhat";
import { getAddress, parseGwei } from "viem";
describe("FundManager", function () {
    async function deployFundManagerFixture() {
        const [owner, user] = await hre.viem.getWalletClients();
        const fundManager = await hre.viem.deployContract("FundManager", []);
        const sampleToken = await hre.viem.deployContract("TestToken", [BigInt(1000000)]);
        const publicClient = await hre.viem.getPublicClient();
        return {
            owner,
            user,
            fundManager,
            sampleToken,
            publicClient
        }
    }
    describe("Deployment", function () {
        it("Should set the right owner", async function () {
            const { fundManager, owner } = await loadFixture(deployFundManagerFixture);
        });
        it("Should allow a user to deposit tokens to contract", async function () {
            const { fundManager, user, sampleToken } = await loadFixture(deployFundManagerFixture);
            const depositAmount = BigInt(1000);
            await sampleToken.write.transfer([user.account.address, depositAmount]);
            await sampleToken.write.approve([fundManager.address, depositAmount], {
                account: user.account,
            });
            await fundManager.write.depositFunds([{ depositor: user.account.address, amount: depositAmount, token: sampleToken.address }], {
                account: user.account
            });
            const contractBalance = await sampleToken.read.balanceOf([
                fundManager.address,
            ]);
            //Get user balance in the contract
            const userBalance = await fundManager.read.getUserBalance([user.account.address, sampleToken.address]);
            expect(userBalance).to.equal(depositAmount);
            expect(contractBalance).to.equal(depositAmount);
        })
        it("Should allow a user to withdraw tokens from contract", async function () {
            const { fundManager, user, sampleToken } = await loadFixture(deployFundManagerFixture);
            const depositAmount = BigInt(1000);
            const withdrawAmount = BigInt(400);
            await sampleToken.write.transfer([user.account.address, depositAmount]);
            await sampleToken.write.approve([fundManager.address, depositAmount], {
                account: user.account,
            });
            await fundManager.write.depositFunds([{ depositor: user.account.address, amount: depositAmount, token: sampleToken.address }], {
                account: user.account
            });
            // Withdraw funds
            await fundManager.write.withdrawFunds([sampleToken.address, withdrawAmount], {
                account: user.account
            });
            const contractBalance = await sampleToken.read.balanceOf([
                fundManager.address,
            ]);
            const userBalance = await fundManager.read.getUserBalance([user.account.address, sampleToken.address]);
            expect(userBalance).to.equal(depositAmount - withdrawAmount);
            expect(contractBalance).to.equal(depositAmount - withdrawAmount);
        })
        it("Should not allow a user to withdraw more than their balance", async function () {
            const { fundManager, user, sampleToken } = await loadFixture(deployFundManagerFixture);
            const depositAmount = BigInt(1000);
            const withdrawAmount = BigInt(1500);
            await sampleToken.write.transfer([user.account.address, depositAmount]);
            await sampleToken.write.approve([fundManager.address, depositAmount], {
                account: user.account,
            });
            await fundManager.write.depositFunds([{ depositor: user.account.address, amount: depositAmount, token: sampleToken.address }], {
                account: user.account
            });
            // Attempt to withdraw more than balance
            await expect(
                fundManager.write.withdrawFunds([sampleToken.address, withdrawAmount], {
                    account: user.account
                })
            ).to.be.rejectedWith("Insufficient balance");
        })
        it("Should allow multiple users to deposit and withdraw independently", async function () {
            const { fundManager, owner, user, sampleToken, publicClient } = await loadFixture(deployFundManagerFixture);
            const depositAmountUser = BigInt(1000);
            const depositAmountOwner = BigInt(2000);
            const withdrawAmountUser = BigInt(400);
            const withdrawAmountOwner = BigInt(800);
            // Transfer tokens to user
            const transferHash = await sampleToken.write.transfer([user.account.address, depositAmountUser]);
            await publicClient.waitForTransactionReceipt({hash: transferHash});
            // Owner approves and deposits
            await sampleToken.write.approve([fundManager.address, depositAmountOwner], {
                account: owner.account,
            });
            const ownerDepositHash =  await fundManager.write.depositFunds([{ depositor: owner.account.address, amount: depositAmountOwner, token: sampleToken.address }], {
                account: owner.account
            });
            await publicClient.waitForTransactionReceipt({hash: ownerDepositHash});
          
            // User approves and deposits
         const approvalHash =    await sampleToken.write.approve([fundManager.address, depositAmountUser], {
                account: user.account,
            });
            await publicClient.waitForTransactionReceipt({hash: approvalHash});
            const userDepositHash = await fundManager.write.depositFunds([{ depositor: user.account.address, amount: depositAmountUser, token: sampleToken.address }], {
                account: user.account
            });
            await publicClient.waitForTransactionReceipt({hash: userDepositHash});
            // Withdraw funds
            const ownerWithdrawHash = await fundManager.write.withdrawFunds([sampleToken.address, withdrawAmountOwner], {
                account: owner.account
            });
            await publicClient.waitForTransactionReceipt({hash: ownerWithdrawHash});
            const userWithdrawHash = await fundManager.write.withdrawFunds([sampleToken.address, withdrawAmountUser], {
                account: user.account
            });
            await publicClient.waitForTransactionReceipt({hash: userWithdrawHash});
            // Check balances
            const ownerBalance = await fundManager.read.getUserBalance([owner.account.address, sampleToken.address]);
            const userBalance = await fundManager.read.getUserBalance([user.account.address, sampleToken.address]);
            expect(ownerBalance).to.equal(depositAmountOwner - withdrawAmountOwner);
            expect(userBalance).to.equal(depositAmountUser - withdrawAmountUser);
        })
        // it("should handle fundUser trades successfully", async function () {
        //     const { fundManager, user, sampleToken, owner, publicClient } = await loadFixture(deployFundManagerFixture);
        //     const depositAmount = BigInt(1000);
        //     const tradeAmount = BigInt(300);
        //     await sampleToken.write.transfer([user.account.address, depositAmount]);
        //     await sampleToken.write.approve([fundManager.address, depositAmount], {
        //         account: user.account,
        //     });
        //     const hash = await fundManager.write.depositFunds([{ depositor: user.account.address, amount: depositAmount, token: sampleToken.address }], {
        //         account: user.account
        //     });
        //     await publicClient.waitForTransactionReceipt({
        //         hash: getAddress(hash),
        //     });
        //     await fundManager.write.fundUserTrade([user.account.address, sampleToken.address, tradeAmount], {
        //         account: owner.account
        //     });
        //     const userBalance = await fundManager.read.getUserBalance([user.account.address, sampleToken.address]);
        //     expect(userBalance).to.equal(depositAmount);
        // })
    })
})