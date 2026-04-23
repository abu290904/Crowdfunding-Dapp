import { useState } from "react";
import { useCampaigns } from "../hooks/useCampaigns";
import { useWallet } from "../hooks/useWallet";

function daysLeft(ts) {
  const diff = ts * 1000 - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

function fmtDate(ts) {
  return new Date(ts * 1000).toLocaleDateString();
}

export default function CampaignCard({ campaign }) {
  const { account } = useWallet();
  const { donate, withdrawFunds, claimRefund } = useCampaigns();
  const [donateAmt, setDonateAmt] = useState("");
  const [showDonate, setShowDonate] = useState(false);
  const [txPending, setTxPending] = useState(false);
  const [txHash, setTxHash] = useState(null);
  const [txError, setTxError] = useState(null);

  const isCreator =
    account && account.toLowerCase() === campaign.creator.toLowerCase();
  const canDonate = account && campaign.status === "active";
  const canWithdraw = isCreator && campaign.status === "funded";
  const canRefund =
    account &&
    campaign.status === "expired" &&
    campaign.myContribution > 0;

  async function handleDonate() {
    if (!donateAmt || isNaN(donateAmt) || Number(donateAmt) <= 0) return;
    try {
      setTxPending(true);
      setTxError(null);
      const hash = await donate(campaign.address, donateAmt);
      setTxHash(hash);
      setShowDonate(false);
      setDonateAmt("");
    } catch (err) {
      setTxError(err.reason || err.message || "Transaction failed");
    } finally {
      setTxPending(false);
    }
  }

  async function handleWithdraw() {
    try {
      setTxPending(true);
      setTxError(null);
      const hash = await withdrawFunds(campaign.address);
      setTxHash(hash);
    } catch (err) {
      setTxError(err.reason || err.message || "Transaction failed");
    } finally {
      setTxPending(false);
    }
  }

  async function handleRefund() {
    try {
      setTxPending(true);
      setTxError(null);
      const hash = await claimRefund(campaign.address);
      setTxHash(hash);
    } catch (err) {
      setTxError(err.reason || err.message || "Transaction failed");
    } finally {
      setTxPending(false);
    }
  }

  const statusLabels = {
    active: { label: "Active", cls: "badge-active" },
    funded: { label: "Funded", cls: "badge-funded" },
    expired: { label: "Expired", cls: "badge-expired" },
    withdrawn: { label: "Withdrawn", cls: "badge-withdrawn" },
  };
  const s = statusLabels[campaign.status] || statusLabels.active;

  return (
    <div className="campaign-card">
      <div className="card-header">
        <h3 className="card-title">{campaign.title}</h3>
        <span className={`badge ${s.cls}`}>{s.label}</span>
      </div>

      <p className="card-desc">{campaign.description}</p>

      <div className="progress-section">
        <div className="progress-bar">
          <div
            className={`progress-fill ${campaign.status === "funded" ? "filled" : ""}`}
            style={{ width: `${campaign.pct}%` }}
          />
        </div>
        <div className="progress-meta">
          <span>
            <strong>{campaign.raised.toFixed(4)}</strong> ETH raised
          </span>
          <span>
            <strong>{campaign.pct}%</strong> of {campaign.target} ETH
          </span>
        </div>
        <div className="progress-meta muted">
          <span>{campaign.donorCount} donors</span>
          <span>
            {campaign.status === "active"
              ? `${daysLeft(campaign.deadline)} days left`
              : `Ended ${fmtDate(campaign.deadline)}`}
          </span>
        </div>
      </div>

      {campaign.myContribution > 0 && (
        <div className="my-contribution">
          Your contribution: {campaign.myContribution.toFixed(4)} ETH
        </div>
      )}

      {txHash && (
        <a
          className="tx-link"
          href={`https://sepolia.etherscan.io/tx/${txHash}`}
          target="_blank"
          rel="noreferrer"
        >
          View on Etherscan ↗
        </a>
      )}

      {txError && <div className="tx-error">{txError}</div>}

      <div className="card-actions">
        {canDonate && !showDonate && (
          <button
            className="btn btn-primary"
            onClick={() => setShowDonate(true)}
            disabled={txPending}
          >
            Donate ETH
          </button>
        )}

        {canDonate && showDonate && (
          <div className="donate-inline">
            <input
              type="number"
              placeholder="Amount in ETH"
              value={donateAmt}
              onChange={(e) => setDonateAmt(e.target.value)}
              min="0.001"
              step="0.001"
            />
            <button
              className="btn btn-primary"
              onClick={handleDonate}
              disabled={txPending}
            >
              {txPending ? "Confirming..." : "Confirm"}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => setShowDonate(false)}
            >
              Cancel
            </button>
          </div>
        )}

        {canWithdraw && (
          <button
            className="btn btn-success"
            onClick={handleWithdraw}
            disabled={txPending}
          >
            {txPending ? "Withdrawing..." : "Withdraw Funds"}
          </button>
        )}

        {canRefund && (
          <button
            className="btn btn-warning"
            onClick={handleRefund}
            disabled={txPending}
          >
            {txPending ? "Claiming..." : "Claim Refund"}
          </button>
        )}

        {!account && campaign.status === "active" && (
          <button className="btn btn-ghost" disabled>
            Connect wallet to donate
          </button>
        )}
      </div>

      <div className="card-footer-meta">
        <span title={campaign.address}>
          Contract: {campaign.address.slice(0, 8)}...
        </span>
        <a
          href={`https://sepolia.etherscan.io/address/${campaign.address}`}
          target="_blank"
          rel="noreferrer"
          className="etherscan-link"
        >
          Etherscan ↗
        </a>
      </div>
    </div>
  );
}
