import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "./useWallet";
import { FACTORY_ABI, CAMPAIGN_ABI } from "../utils/contractABI";
import { FACTORY_ADDRESS } from "../utils/contractConfig";

export function useCampaigns() {
  const { provider, signer, account, isCorrectNetwork } = useWallet();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getFactory = useCallback(
    (withSigner = false) => {
      if (!provider) return null;
      return new ethers.Contract(
        FACTORY_ADDRESS,
        FACTORY_ABI,
        withSigner && signer ? signer : provider
      );
    },
    [provider, signer]
  );

  const getCampaignContract = useCallback(
    (address, withSigner = false) => {
      if (!provider) return null;
      return new ethers.Contract(
        address,
        CAMPAIGN_ABI,
        withSigner && signer ? signer : provider
      );
    },
    [provider, signer]
  );

  const fetchCampaigns = useCallback(async () => {
    if (!provider || !isCorrectNetwork) return;
    try {
      setLoading(true);
      setError(null);
      const factory = getFactory();
      const addresses = await factory.getDeployedCampaigns();

      const data = await Promise.all(
        addresses.map(async (addr) => {
          const c = getCampaignContract(addr);
          const details = await c.getCampaignDetails();
          const myContribution = account
            ? await c.getContribution(account)
            : 0n;
          const now = Math.floor(Date.now() / 1000);
          const deadlineTs = Number(details.deadline);
          const raised = Number(ethers.formatEther(details.amountRaised));
          const target = Number(ethers.formatEther(details.targetAmount));

          let status = "active";
          if (details.withdrawn || details.closed) status = "withdrawn";
          else if (raised >= target) status = "funded";
          else if (now > deadlineTs) status = "expired";

          return {
            address: addr,
            creator: details.creator,
            title: details.title,
            description: details.description,
            target,
            raised,
            deadline: deadlineTs,
            donorCount: Number(details.donorCount),
            withdrawn: details.withdrawn,
            closed: details.closed,
            status,
            myContribution: Number(ethers.formatEther(myContribution)),
            pct: Math.min(100, Math.round((raised / target) * 100)),
          };
        })
      );

      setCampaigns(data.reverse());
    } catch (err) {
      setError("Failed to load campaigns: " + err.message);
    } finally {
      setLoading(false);
    }
  }, [provider, signer, account, isCorrectNetwork, getFactory, getCampaignContract]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  // Real-time event subscription
  useEffect(() => {
    if (!provider || !isCorrectNetwork) return;
    const factory = getFactory();
    if (!factory) return;
    factory.on("CampaignCreated", fetchCampaigns);
    return () => factory.off("CampaignCreated", fetchCampaigns);
  }, [provider, isCorrectNetwork, getFactory, fetchCampaigns]);

  const createCampaign = useCallback(
    async (title, description, targetEth, deadlineTs) => {
      const factory = getFactory(true);
      if (!factory) throw new Error("Not connected");
      const tx = await factory.createCampaign(
        title,
        description,
        ethers.parseEther(String(targetEth)),
        deadlineTs
      );
      await tx.wait();
      await fetchCampaigns();
      return tx.hash;
    },
    [getFactory, fetchCampaigns]
  );

  const donate = useCallback(
    async (campaignAddress, amountEth) => {
      const c = getCampaignContract(campaignAddress, true);
      if (!c) throw new Error("Not connected");
      const tx = await c.donate({ value: ethers.parseEther(String(amountEth)) });
      await tx.wait();
      await fetchCampaigns();
      return tx.hash;
    },
    [getCampaignContract, fetchCampaigns]
  );

  const withdrawFunds = useCallback(
    async (campaignAddress) => {
      const c = getCampaignContract(campaignAddress, true);
      if (!c) throw new Error("Not connected");
      const tx = await c.withdrawFunds();
      await tx.wait();
      await fetchCampaigns();
      return tx.hash;
    },
    [getCampaignContract, fetchCampaigns]
  );

  const claimRefund = useCallback(
    async (campaignAddress) => {
      const c = getCampaignContract(campaignAddress, true);
      if (!c) throw new Error("Not connected");
      const tx = await c.claimRefund();
      await tx.wait();
      await fetchCampaigns();
      return tx.hash;
    },
    [getCampaignContract, fetchCampaigns]
  );

  return {
    campaigns,
    loading,
    error,
    fetchCampaigns,
    createCampaign,
    donate,
    withdrawFunds,
    claimRefund,
  };
}
