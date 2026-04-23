// ABI for CrowdfundingFactory
export const FACTORY_ABI = [
  "function createCampaign(string memory _title, string memory _description, uint256 _targetAmount, uint256 _deadline) public returns (address)",
  "function getDeployedCampaigns() public view returns (address[] memory)",
  "function getCampaignCount() public view returns (uint256)",
  "event CampaignCreated(address indexed campaignAddress, address indexed creator, string title, uint256 target, uint256 deadline)"
];

// ABI for individual Campaign
export const CAMPAIGN_ABI = [
  "function donate() external payable",
  "function withdrawFunds() external",
  "function claimRefund() external",
  "function getCampaignDetails() external view returns (address creator, string title, string description, uint256 targetAmount, uint256 deadline, uint256 amountRaised, bool withdrawn, bool closed, uint256 donorCount)",
  "function getDonors() external view returns (address[] memory)",
  "function getContribution(address donor) external view returns (uint256)",
  "function creator() external view returns (address)",
  "function title() external view returns (string)",
  "function description() external view returns (string)",
  "function targetAmount() external view returns (uint256)",
  "function deadline() external view returns (uint256)",
  "function amountRaised() external view returns (uint256)",
  "function withdrawn() external view returns (bool)",
  "function closed() external view returns (bool)",
  "event DonationReceived(address indexed donor, uint256 amount, uint256 totalRaised)",
  "event FundsWithdrawn(address indexed creator, uint256 amount)",
  "event RefundClaimed(address indexed donor, uint256 amount)"
];
