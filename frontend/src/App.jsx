import { useState } from "react";
import { WalletProvider } from "./hooks/useWallet";
import { useCampaigns } from "./hooks/useCampaigns";
import Navbar from "./components/Navbar";
import CampaignCard from "./components/CampaignCard";
import CreateCampaign from "./components/CreateCampaign";
import "./App.css";

function CampaignList() {
  const { campaigns, loading, error, fetchCampaigns } = useCampaigns();

  if (loading) return <div className="loading">Loading campaigns from blockchain...</div>;
  if (error) return <div className="error-state">{error}</div>;
  if (!campaigns.length)
    return (
      <div className="empty-state">
        No campaigns deployed yet. Be the first to create one!
      </div>
    );

  return (
    <div className="campaign-grid">
      {campaigns.map((c) => (
        <CampaignCard key={c.address} campaign={c} />
      ))}
    </div>
  );
}

function StatsBar({ campaigns }) {
  const total = campaigns.length;
  const raised = campaigns.reduce((s, c) => s + c.raised, 0).toFixed(3);
  const active = campaigns.filter((c) => c.status === "active").length;

  return (
    <div className="stats-bar">
      <div className="stat">
        <div className="stat-val">{total}</div>
        <div className="stat-label">Campaigns</div>
      </div>
      <div className="stat">
        <div className="stat-val">{raised}</div>
        <div className="stat-label">ETH raised</div>
      </div>
      <div className="stat">
        <div className="stat-val">{active}</div>
        <div className="stat-label">Active now</div>
      </div>
    </div>
  );
}

function AppInner() {
  const [tab, setTab] = useState("browse");
  const { campaigns } = useCampaigns();

  return (
    <div className="app">
      <Navbar />

      <main className="main">
        <StatsBar campaigns={campaigns} />

        <div className="tabs">
          {["browse", "create"].map((t) => (
            <button
              key={t}
              className={`tab ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t === "browse" ? "Browse campaigns" : "Create campaign"}
            </button>
          ))}
        </div>

        {tab === "browse" && <CampaignList />}
        {tab === "create" && (
          <CreateCampaign onCreated={() => setTab("browse")} />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <WalletProvider>
      <AppInner />
    </WalletProvider>
  );
}
