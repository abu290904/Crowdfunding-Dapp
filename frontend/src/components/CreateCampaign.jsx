import { useState } from "react";
import { useCampaigns } from "../hooks/useCampaigns";
import { useWallet } from "../hooks/useWallet";

export default function CreateCampaign({ onCreated }) {
  const { account, isCorrectNetwork } = useWallet();
  const { createCampaign } = useCampaigns();

  const [form, setForm] = useState({
    title: "",
    description: "",
    target: "",
    deadline: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState(null);
  const [error, setError] = useState(null);

  const minDate = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!account || !isCorrectNetwork) return;

    setError(null);
    setTxHash(null);

    if (!form.title.trim()) return setError("Title is required");
    if (!form.description.trim()) return setError("Description is required");
    if (!form.target || Number(form.target) <= 0)
      return setError("Enter a valid target amount");
    if (!form.deadline) return setError("Deadline is required");

    const deadlineTs = Math.floor(new Date(form.deadline).getTime() / 1000);
    if (deadlineTs <= Math.floor(Date.now() / 1000))
      return setError("Deadline must be in the future");

    try {
      setSubmitting(true);
      const hash = await createCampaign(
        form.title,
        form.description,
        form.target,
        deadlineTs
      );
      setTxHash(hash);
      setForm({ title: "", description: "", target: "", deadline: "" });
      if (onCreated) onCreated();
    } catch (err) {
      setError(err.reason || err.message || "Transaction failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!account) {
    return (
      <div className="empty-state">
        Connect your MetaMask wallet to create a campaign.
      </div>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <div className="empty-state warning">
        Please switch MetaMask to the Sepolia TestNet to continue.
      </div>
    );
  }

  return (
    <div className="create-form-wrap">
      <h2 className="section-heading">Launch a new campaign</h2>
      <p className="section-sub">
        Your campaign is deployed as a smart contract on Ethereum Sepolia TestNet.
        All data is stored on-chain.
      </p>

      <form onSubmit={handleSubmit} className="create-form">
        <div className="form-group">
          <label>Campaign title</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Solar panels for rural schools"
            maxLength={100}
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Describe your campaign goal and how funds will be used..."
            rows={4}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Target amount (ETH)</label>
            <input
              name="target"
              type="number"
              value={form.target}
              onChange={handleChange}
              placeholder="1.0"
              min="0.001"
              step="0.001"
            />
          </div>

          <div className="form-group">
            <label>Deadline</label>
            <input
              name="deadline"
              type="date"
              value={form.deadline}
              onChange={handleChange}
              min={minDate}
            />
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        {txHash && (
          <div className="form-success">
            Campaign deployed!{" "}
            <a
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
            >
              View transaction ↗
            </a>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={submitting}
        >
          {submitting
            ? "Deploying to blockchain..."
            : "Deploy campaign to Ethereum"}
        </button>
      </form>
    </div>
  );
}
