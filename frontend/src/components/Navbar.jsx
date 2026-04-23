import { useWallet } from "../hooks/useWallet";

function shortAddr(addr) {
  return addr ? addr.slice(0, 6) + "..." + addr.slice(-4) : "";
}

export default function Navbar() {
  const {
    account,
    isConnecting,
    isCorrectNetwork,
    error,
    connect,
    disconnect,
    switchNetwork,
    networkName,
  } = useWallet();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="brand-icon">CF</div>
        <span className="brand-name">CryptoFund</span>
        <span className="brand-network">{networkName}</span>
      </div>

      <div className="navbar-actions">
        {error && <span className="nav-error">{error}</span>}

        {account && !isCorrectNetwork && (
          <button className="btn btn-warning" onClick={switchNetwork}>
            Switch to Sepolia
          </button>
        )}

        {!account ? (
          <button
            className="btn btn-primary"
            onClick={connect}
            disabled={isConnecting}
          >
            {isConnecting ? "Connecting..." : "Connect MetaMask"}
          </button>
        ) : (
          <div className="wallet-info">
            <div className="wallet-dot" />
            <span className="wallet-addr">{shortAddr(account)}</span>
            <button className="btn btn-ghost" onClick={disconnect}>
              Disconnect
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
