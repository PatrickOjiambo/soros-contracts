import {
  time,
  loadFixture,
} from "@nomicfoundation/hardhat-toolbox-viem/network-helpers";
import { expect } from "chai";
import hre from "hardhat";
import { getAddress, parseGwei } from "viem";
describe("FundManager", function(){
    async function deployFundManagerFixture() {
        const [owner, user] = await hre.viem.getWalletClients();
        const fundManager = await hre.viem.deployContract("FundManager", []);
        const sampleToken = await hre.viem.deployContract("TestToken", [BigInt(1000000)]);
        return {
            owner,
            user,
            fundManager,
            sampleToken,
        }
    }
    describe("Deployment", function(){
        it("Should set the right owner", async function(){
            const { fundManager, owner } = await loadFixture(deployFundManagerFixture);
        });
        it("Should allow a user to deposit tokens to contract", async function(){
            const { fundManager, user, sampleToken } = await loadFixture(deployFundManagerFixture);
            const depositAmount = BigInt(1000);
            await sampleToken.write.transfer([user.account.address, depositAmount]);
            await sampleToken.write.approve([fundManager.address, depositAmount], {
                account: user.account,
            });
            await fundManager.write.depositFunds([{depositor: user.account.address, amount: depositAmount, token: sampleToken.address}], {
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
        it("Should allow a user to withdraw tokens from contract", async function(){
            const { fundManager, user, sampleToken } = await loadFixture(deployFundManagerFixture);
            const depositAmount = BigInt(1000);
            const withdrawAmount = BigInt(400);
            await sampleToken.write.transfer([user.account.address, depositAmount]);
            await sampleToken.write.approve([fundManager.address, depositAmount], {
                account: user.account,
            });
            await fundManager.write.depositFunds([{depositor: user.account.address, amount: depositAmount, token: sampleToken.address}], {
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
        it("Should not allow a user to withdraw more than their balance", async function(){
            const { fundManager, user, sampleToken } = await loadFixture(deployFundManagerFixture);
            const depositAmount = BigInt(1000);
            const withdrawAmount = BigInt(1500);
            await sampleToken.write.transfer([user.account.address, depositAmount]);
            await sampleToken.write.approve([fundManager.address, depositAmount], {
                account: user.account,
            });
            await fundManager.write.depositFunds([{depositor: user.account.address, amount: depositAmount, token: sampleToken.address}], {
                account: user.account
            });
            // Attempt to withdraw more than balance
            await expect(
                fundManager.write.withdrawFunds([sampleToken.address, withdrawAmount], {
                    account: user.account
                })
            ).to.be.rejectedWith("Insufficient balance");
        })
})
})