const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("CrowdfundingFactory", function () {
  let factory, owner, donor1, donor2;

  beforeEach(async () => {
    [owner, donor1, donor2] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("CrowdfundingFactory");
    factory = await Factory.deploy();
  });

  it("deploys a campaign and records it", async () => {
    const deadline = (await time.latest()) + 86400 * 30;
    await factory.createCampaign(
      "Test Campaign",
      "A test",
      ethers.parseEther("1.0"),
      deadline
    );
    expect(await factory.getCampaignCount()).to.equal(1);
  });

  it("emits CampaignCreated event", async () => {
    const deadline = (await time.latest()) + 86400;
    await expect(
      factory.createCampaign("T", "D", ethers.parseEther("1"), deadline)
    ).to.emit(factory, "CampaignCreated");
  });

  it("reverts if target is 0", async () => {
    const deadline = (await time.latest()) + 86400;
    await expect(
      factory.createCampaign("T", "D", 0, deadline)
    ).to.be.revertedWith("Target must be greater than 0");
  });

  it("reverts if deadline is in the past", async () => {
    const past = (await time.latest()) - 1;
    await expect(
      factory.createCampaign("T", "D", ethers.parseEther("1"), past)
    ).to.be.revertedWith("Deadline must be in the future");
  });
});

describe("Campaign", function () {
  let factory, campaign, owner, donor1, donor2;
  const TARGET = ethers.parseEther("2.0");

  async function deployCampaign(daysAhead = 30) {
    const deadline = (await time.latest()) + 86400 * daysAhead;
    const tx = await factory.createCampaign(
      "Solar Panels",
      "Clean energy project",
      TARGET,
      deadline
    );
    const receipt = await tx.wait();
    const event = receipt.logs.find(
      (l) => l.fragment && l.fragment.name === "CampaignCreated"
    );
    const campaignAddress = event.args.campaignAddress;
    return await ethers.getContractAt("Campaign", campaignAddress);
  }

  beforeEach(async () => {
    [owner, donor1, donor2] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("CrowdfundingFactory");
    factory = await Factory.deploy();
    campaign = await deployCampaign();
  });

  describe("Donations", () => {
    it("accepts ETH donation", async () => {
      await campaign.connect(donor1).donate({ value: ethers.parseEther("0.5") });
      expect(await campaign.amountRaised()).to.equal(ethers.parseEther("0.5"));
    });

    it("tracks individual contributions", async () => {
      await campaign.connect(donor1).donate({ value: ethers.parseEther("1.0") });
      expect(await campaign.getContribution(donor1.address)).to.equal(
        ethers.parseEther("1.0")
      );
    });

    it("emits DonationReceived event", async () => {
      await expect(
        campaign.connect(donor1).donate({ value: ethers.parseEther("0.3") })
      ).to.emit(campaign, "DonationReceived");
    });

    it("reverts zero donation", async () => {
      await expect(
        campaign.connect(donor1).donate({ value: 0 })
      ).to.be.revertedWithCustomError(campaign, "ZeroDonation");
    });

    it("reverts donation after deadline", async () => {
      await time.increase(86400 * 31);
      await expect(
        campaign.connect(donor1).donate({ value: ethers.parseEther("0.5") })
      ).to.be.revertedWithCustomError(campaign, "DeadlinePassed");
    });
  });

  describe("Withdrawal", () => {
    it("creator can withdraw after goal met", async () => {
      await campaign.connect(donor1).donate({ value: ethers.parseEther("1.0") });
      await campaign.connect(donor2).donate({ value: ethers.parseEther("1.0") });
      await time.increase(86400 * 31);

      const before = await ethers.provider.getBalance(owner.address);
      await campaign.connect(owner).withdrawFunds();
      const after = await ethers.provider.getBalance(owner.address);

      expect(after).to.be.greaterThan(before);
    });

    it("reverts withdrawal before deadline", async () => {
      await campaign.connect(donor1).donate({ value: TARGET });
      await expect(
        campaign.connect(owner).withdrawFunds()
      ).to.be.revertedWithCustomError(campaign, "DeadlineNotReached");
    });

    it("reverts withdrawal if goal not met", async () => {
      await campaign
        .connect(donor1)
        .donate({ value: ethers.parseEther("0.5") });
      await time.increase(86400 * 31);
      await expect(
        campaign.connect(owner).withdrawFunds()
      ).to.be.revertedWithCustomError(campaign, "GoalNotMet");
    });

    it("reverts double withdrawal", async () => {
      await campaign.connect(donor1).donate({ value: TARGET });
      await time.increase(86400 * 31);
      await campaign.connect(owner).withdrawFunds();
      await expect(
        campaign.connect(owner).withdrawFunds()
      ).to.be.revertedWithCustomError(campaign, "AlreadyWithdrawn");
    });

    it("reverts if non-creator tries to withdraw", async () => {
      await campaign.connect(donor1).donate({ value: TARGET });
      await time.increase(86400 * 31);
      await expect(
        campaign.connect(donor1).withdrawFunds()
      ).to.be.revertedWithCustomError(campaign, "NotCreator");
    });
  });

  describe("Refunds", () => {
    it("donor can claim refund if goal not met", async () => {
      await campaign
        .connect(donor1)
        .donate({ value: ethers.parseEther("0.5") });
      await time.increase(86400 * 31);

      const before = await ethers.provider.getBalance(donor1.address);
      await campaign.connect(donor1).claimRefund();
      const after = await ethers.provider.getBalance(donor1.address);

      expect(after).to.be.greaterThan(before);
    });

    it("reverts refund if goal was met", async () => {
      await campaign.connect(donor1).donate({ value: TARGET });
      await time.increase(86400 * 31);
      await expect(
        campaign.connect(donor1).claimRefund()
      ).to.be.revertedWithCustomError(campaign, "GoalAlreadyMet");
    });

    it("reverts refund if donor did not contribute", async () => {
      await time.increase(86400 * 31);
      await expect(
        campaign.connect(donor2).claimRefund()
      ).to.be.revertedWithCustomError(campaign, "NothingToRefund");
    });

    it("reverts double refund", async () => {
      await campaign
        .connect(donor1)
        .donate({ value: ethers.parseEther("0.5") });
      await time.increase(86400 * 31);
      await campaign.connect(donor1).claimRefund();
      await expect(
        campaign.connect(donor1).claimRefund()
      ).to.be.revertedWithCustomError(campaign, "NothingToRefund");
    });
  });
});
