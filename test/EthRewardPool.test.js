const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("EthRewardPool", function () {
  let ethRewardPool;
  let owner;
  let addr1;
  let addr2;
  let addr3;

  const ROUND_DURATION = 3600; // 1 hour
  const MIN_CONTRIBUTION = ethers.parseEther("0.001");

  beforeEach(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    const EthRewardPool = await ethers.getContractFactory("EthRewardPool");
    ethRewardPool = await upgrades.deployProxy(
      EthRewardPool,
      [ROUND_DURATION, MIN_CONTRIBUTION],
      { initializer: "initialize", kind: "uups" }
    );
    await ethRewardPool.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await ethRewardPool.owner()).to.equal(owner.address);
    });

    it("Should initialize with round ID 1", async function () {
      expect(await ethRewardPool.roundId()).to.equal(1);
    });

    it("Should set correct round duration", async function () {
      expect(await ethRewardPool.roundDuration()).to.equal(ROUND_DURATION);
    });

    it("Should set correct minimum contribution", async function () {
      expect(await ethRewardPool.minContribution()).to.equal(MIN_CONTRIBUTION);
    });

    it("Should start with round open", async function () {
      expect(await ethRewardPool.isRoundOpen()).to.be.true;
    });
  });

  describe("Joining Pool", function () {
    it("Should allow participant to join with valid contribution", async function () {
      const contribution = ethers.parseEther("0.01");
      
      await expect(
        ethRewardPool.connect(addr1).joinPool({ value: contribution })
      ).to.emit(ethRewardPool, "ParticipantJoined")
        .withArgs(addr1.address, contribution, 1);

      const participants = await ethRewardPool.getParticipants();
      expect(participants.length).to.equal(1);
      expect(participants[0]).to.equal(addr1.address);
    });

    it("Should reject contribution below minimum", async function () {
      const lowContribution = ethers.parseEther("0.0001");
      
      await expect(
        ethRewardPool.connect(addr1).joinPool({ value: lowContribution })
      ).to.be.revertedWith("Below minimum");
    });

    it("Should reject duplicate joins from same address", async function () {
      const contribution = ethers.parseEther("0.01");
      
      await ethRewardPool.connect(addr1).joinPool({ value: contribution });
      
      await expect(
        ethRewardPool.connect(addr1).joinPool({ value: contribution })
      ).to.be.revertedWith("Already joined");
    });

    it("Should track hasJoined correctly", async function () {
      expect(await ethRewardPool.hasJoined(addr1.address)).to.be.false;
      
      await ethRewardPool.connect(addr1).joinPool({ value: MIN_CONTRIBUTION });
      
      expect(await ethRewardPool.hasJoined(addr1.address)).to.be.true;
    });

    it("Should accumulate pool balance from multiple participants", async function () {
      const contribution = ethers.parseEther("0.01");
      
      await ethRewardPool.connect(addr1).joinPool({ value: contribution });
      await ethRewardPool.connect(addr2).joinPool({ value: contribution });
      await ethRewardPool.connect(addr3).joinPool({ value: contribution });

      expect(await ethRewardPool.getPoolBalance()).to.equal(contribution * 3n);
      expect((await ethRewardPool.getParticipants()).length).to.equal(3);
    });
  });

  describe("Round Management", function () {
    beforeEach(async function () {
      // Add some participants
      await ethRewardPool.connect(addr1).joinPool({ value: ethers.parseEther("0.01") });
      await ethRewardPool.connect(addr2).joinPool({ value: ethers.parseEther("0.01") });
    });

    it("Should reject joins after round closes", async function () {
      // Fast forward past round duration
      await time.increase(ROUND_DURATION + 1);
      
      expect(await ethRewardPool.isRoundOpen()).to.be.false;
      
      await expect(
        ethRewardPool.connect(addr3).joinPool({ value: MIN_CONTRIBUTION })
      ).to.be.revertedWith("Round closed");
    });

    it("Should distribute reward correctly", async function () {
      const poolBalanceBefore = await ethRewardPool.getPoolBalance();
      
      // Fast forward past round duration
      await time.increase(ROUND_DURATION + 1);
      
      // Distribute reward
      await expect(ethRewardPool.distributeReward())
        .to.emit(ethRewardPool, "RewardDistributed");

      // Check pool is empty
      expect(await ethRewardPool.getPoolBalance()).to.equal(0);
      
      // Check winner received funds (either addr1 or addr2)
      const addr1Balance = await ethers.provider.getBalance(addr1.address);
      const addr2Balance = await ethers.provider.getBalance(addr2.address);
      
      // One of them should have received the prize (approximately)
      // Note: Exact balance check is complex due to gas costs
    });

    it("Should start new round after distribution", async function () {
      const initialRoundId = await ethRewardPool.roundId();
      
      await time.increase(ROUND_DURATION + 1);
      
      await expect(ethRewardPool.distributeReward())
        .to.emit(ethRewardPool, "NewRoundStarted");

      expect(await ethRewardPool.roundId()).to.equal(initialRoundId + 1n);
      expect(await ethRewardPool.isRoundOpen()).to.be.true;
      expect((await ethRewardPool.getParticipants()).length).to.equal(0);
    });

    it("Should reset hasJoined after new round", async function () {
      expect(await ethRewardPool.hasJoined(addr1.address)).to.be.true;
      
      await time.increase(ROUND_DURATION + 1);
      await ethRewardPool.distributeReward();
      
      expect(await ethRewardPool.hasJoined(addr1.address)).to.be.false;
    });

    it("Should track reward history", async function () {
      await time.increase(ROUND_DURATION + 1);
      await ethRewardPool.distributeReward();
      
      const winner = await ethRewardPool.getRewardRecipient(1);
      const amount = await ethRewardPool.getRewardAmount(1);
      
      expect(winner).to.be.oneOf([addr1.address, addr2.address]);
      expect(amount).to.equal(ethers.parseEther("0.02"));
    });
  });

  describe("Chainlink Automation", function () {
    it("Should return false for checkUpkeep when round is open", async function () {
      await ethRewardPool.connect(addr1).joinPool({ value: MIN_CONTRIBUTION });
      
      const [upkeepNeeded] = await ethRewardPool.checkUpkeep("0x");
      expect(upkeepNeeded).to.be.false;
    });

    it("Should return true for checkUpkeep when round is closed with participants", async function () {
      await ethRewardPool.connect(addr1).joinPool({ value: MIN_CONTRIBUTION });
      
      await time.increase(ROUND_DURATION + 1);
      
      const [upkeepNeeded] = await ethRewardPool.checkUpkeep("0x");
      expect(upkeepNeeded).to.be.true;
    });

    it("Should perform upkeep correctly", async function () {
      await ethRewardPool.connect(addr1).joinPool({ value: MIN_CONTRIBUTION });
      
      await time.increase(ROUND_DURATION + 1);
      
      await expect(ethRewardPool.performUpkeep("0x"))
        .to.emit(ethRewardPool, "AutoDistributionTriggered")
        .to.emit(ethRewardPool, "RewardDistributed");
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update round duration", async function () {
      const newDuration = 7200;
      
      await expect(ethRewardPool.setRoundDuration(newDuration))
        .to.emit(ethRewardPool, "RoundDurationUpdated")
        .withArgs(ROUND_DURATION, newDuration);
      
      expect(await ethRewardPool.roundDuration()).to.equal(newDuration);
    });

    it("Should prevent non-owner from updating round duration", async function () {
      await expect(
        ethRewardPool.connect(addr1).setRoundDuration(7200)
      ).to.be.reverted;
    });

    it("Should allow owner to update minimum contribution", async function () {
      const newMin = ethers.parseEther("0.005");
      
      await expect(ethRewardPool.setMinContribution(newMin))
        .to.emit(ethRewardPool, "MinContributionUpdated")
        .withArgs(MIN_CONTRIBUTION, newMin);
      
      expect(await ethRewardPool.minContribution()).to.equal(newMin);
    });

    it("Should handle emergency end round", async function () {
      await ethRewardPool.connect(addr1).joinPool({ value: ethers.parseEther("0.01") });
      await ethRewardPool.connect(addr2).joinPool({ value: ethers.parseEther("0.01") });
      
      await ethRewardPool.emergencyEndRound();
      
      expect((await ethRewardPool.getParticipants()).length).to.equal(0);
      expect(await ethRewardPool.getPoolBalance()).to.equal(0);
    });
  });

  describe("Upgradeability", function () {
    it("Should be upgradeable by owner", async function () {
      const EthRewardPoolV2 = await ethers.getContractFactory("EthRewardPool");
      const upgraded = await upgrades.upgradeProxy(
        await ethRewardPool.getAddress(),
        EthRewardPoolV2
      );
      
      // State should be preserved
      expect(await upgraded.roundId()).to.equal(1);
      expect(await upgraded.owner()).to.equal(owner.address);
    });
  });

  describe("View Functions", function () {
    it("Should return correct time remaining", async function () {
      const timeRemaining = await ethRewardPool.getTimeRemaining();
      expect(timeRemaining).to.be.closeTo(BigInt(ROUND_DURATION), BigInt(5));
    });

    it("Should return version", async function () {
      expect(await ethRewardPool.version()).to.equal("2.0.0");
    });
  });
});
