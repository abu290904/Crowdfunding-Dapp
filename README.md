# CryptoFund — Decentralized Crowdfunding dApp
### CN6035 Mobile & Distributed Systems — Task 1 Submission

A fully decentralized crowdfunding platform built on Ethereum. Users can create 
fundraising campaigns and donate cryptocurrency. Smart contracts automatically 
manage fund distribution and refunds — no middleman required.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity ^0.8.19 |
| Development Framework | Hardhat |
| Frontend | React.js + Vite |
| Blockchain Library | Ethers.js v6 |
| Wallet | MetaMask |
| TestNet | Ethereum Sepolia |
| Testing | Mocha + Chai |
| Linting | ESLint + Solhint |

---

## Prerequisites

Before you begin, install the following:

1. **Node.js v18+** — https://nodejs.org
2. **MetaMask browser extension** — https://metamask.io
3. **Git** — https://git-scm.com

---

## Installation Guide

### Step 1 — Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/decentralized-crowdfunding.git
cd decentralized-crowdfunding
```

### Step 2 — Install smart contract dependencies

```bash
npm install
```

### Step 3 — Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in:

```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=YOUR_METAMASK_PRIVATE_KEY
```

**Getting a free Infura RPC URL:**
1. Go to https://www.infura.io and create a free account
2. Create a new project → select "Web3 API"
3. Copy the Sepolia endpoint URL

**Exporting your MetaMask private key (use a TEST wallet only):**
1. Open MetaMask → click your account icon
2. Account Details → Export Private Key
3. ⚠️ Never share this key or commit it to GitHub

### Step 4 — Get free Sepolia test ETH

1. Go to https://sepoliafaucet.com or https://faucet.sepolia.dev
2. Paste your MetaMask wallet address
3. Request test ETH (takes ~30 seconds)

### Step 5 — Compile the smart contracts

```bash
npx hardhat compile
```

Expected output:
```
Compiled 2 Solidity files successfully
```

### Step 6 — Run the test suite

```bash
npx hardhat test
```

Expected output:
```
CrowdfundingFactory
  ✔ deploys a campaign and records it
  ✔ emits CampaignCreated event
  ✔ reverts if target is 0
  ✔ reverts if deadline is in the past

Campaign
  Donations
    ✔ accepts ETH donation
    ✔ tracks individual contributions
    ✔ emits DonationReceived event
    ✔ reverts zero donation
    ✔ reverts donation after deadline
  Withdrawal
    ✔ creator can withdraw after goal met
    ✔ reverts withdrawal before deadline
    ✔ reverts withdrawal if goal not met
    ✔ reverts double withdrawal
    ✔ reverts if non-creator tries to withdraw
  Refunds
    ✔ donor can claim refund if goal not met
    ✔ reverts refund if goal was met
    ✔ reverts refund if donor did not contribute
    ✔ reverts double refund

18 passing
```

### Step 7 — Deploy to Sepolia TestNet

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

Expected output:
```
Deploying contracts with account: 0xYourAddress
Account balance: 0.5 ETH
CrowdfundingFactory deployed to: 0xABCDEF...
View on Etherscan: https://sepolia.etherscan.io/address/0xABCDEF...
Contract address saved to: ./frontend/src/utils/contractConfig.js
```

Copy the contract address — it is automatically saved to the frontend config.

### Step 8 — Install and run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open your browser at: **http://localhost:3000**

### Step 9 — Connect MetaMask

1. Open MetaMask in your browser
2. Switch network to **Sepolia Test Network**
   - If Sepolia is not listed: Settings → Networks → Add Network → Add Sepolia
3. Click **Connect MetaMask** in the top right of the app
4. Approve the connection in MetaMask

You are now fully connected to the live Sepolia TestNet. All transactions are real 
(test) blockchain transactions visible on https://sepolia.etherscan.io

---

## Running Locally (No TestNet)

To test without deploying to Sepolia:

```bash
# Terminal 1 — start local Hardhat node
npx hardhat node

# Terminal 2 — deploy to local node
npx hardhat run scripts/deploy.js --network localhost

# Terminal 3 — start frontend
cd frontend && npm run dev
```

In MetaMask, add a custom network: RPC URL `http://127.0.0.1:8545`, Chain ID `31337`.
Import one of the local test accounts shown in Terminal 1.

---

## Code Quality

```bash
# Lint Solidity contracts
npx solhint 'contracts/**/*.sol'

# Lint frontend
cd frontend && npm run lint

# Run all tests
npx hardhat test

# Test coverage
npx hardhat coverage
```

---

## Project Structure

```
decentralized-crowdfunding/
├── contracts/
│   └── Crowdfunding.sol        # CrowdfundingFactory + Campaign contracts
├── scripts/
│   └── deploy.js               # Hardhat deployment script
├── test/
│   └── Crowdfunding.test.js    # 18 unit tests (Mocha + Chai)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── CampaignCard.jsx
│   │   │   └── CreateCampaign.jsx
│   │   ├── hooks/
│   │   │   ├── useWallet.jsx   # MetaMask context
│   │   │   └── useCampaigns.js # Blockchain data + transactions
│   │   ├── utils/
│   │   │   ├── contractABI.js  # Contract ABIs
│   │   │   └── contractConfig.js # Deployed address (auto-generated)
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── hardhat.config.js
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## How It Works

1. **Create campaign** — calls `createCampaign()` on the factory, which deploys a new `Campaign` contract on-chain
2. **Donate** — calls `donate()` on a Campaign contract, sending ETH directly to the contract
3. **Goal met** — creator calls `withdrawFunds()` after deadline; ETH is transferred to their wallet
4. **Goal not met** — donors call `claimRefund()` after deadline; each gets their contribution back
5. **All transactions** are permanently recorded on Ethereum and viewable on Etherscan

---

## License

MIT
