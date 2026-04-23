// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title CrowdfundingFactory
 * @dev Factory contract that deploys and tracks individual Campaign contracts
 */
contract CrowdfundingFactory {
    address[] public deployedCampaigns;

    event CampaignCreated(
        address indexed campaignAddress,
        address indexed creator,
        string title,
        uint256 target,
        uint256 deadline
    );

    function createCampaign(
        string memory _title,
        string memory _description,
        uint256 _targetAmount,
        uint256 _deadline
    ) public returns (address) {
        require(_targetAmount > 0, "Target must be greater than 0");
        require(_deadline > block.timestamp, "Deadline must be in the future");

        Campaign newCampaign = new Campaign(
           payable(msg.sender),
            _title,
            _description,
            _targetAmount,
            _deadline
        );

        deployedCampaigns.push(address(newCampaign));

        emit CampaignCreated(
            address(newCampaign),
            msg.sender,
            _title,
            _targetAmount,
            _deadline
        );

        return address(newCampaign);
    }

    function getDeployedCampaigns() public view returns (address[] memory) {
        return deployedCampaigns;
    }

    function getCampaignCount() public view returns (uint256) {
        return deployedCampaigns.length;
    }
}

/**
 * @title Campaign
 * @dev Individual campaign contract with donation, withdrawal and refund logic
 */
contract Campaign {
    // ── State variables ──────────────────────────────────────────
    address payable public creator;
    string public title;
    string public description;
    uint256 public targetAmount;
    uint256 public deadline;
    uint256 public amountRaised;
    bool public withdrawn;
    bool public closed;

    mapping(address => uint256) public contributions;
    address[] public donors;

    // ── Custom errors (gas-efficient) ────────────────────────────
    error NotCreator();
    error DeadlineNotReached();
    error DeadlinePassed();
    error AlreadyWithdrawn();
    error GoalNotMet();
    error GoalAlreadyMet();
    error NothingToRefund();
    error CampaignClosed();
    error ZeroDonation();

    // ── Events ───────────────────────────────────────────────────
    event DonationReceived(address indexed donor, uint256 amount, uint256 totalRaised);
    event FundsWithdrawn(address indexed creator, uint256 amount);
    event RefundClaimed(address indexed donor, uint256 amount);

    // ── Modifiers ────────────────────────────────────────────────
    modifier onlyCreator() {
        if (msg.sender != creator) revert NotCreator();
        _;
    }

    modifier notClosed() {
        if (closed) revert CampaignClosed();
        _;
    }

    constructor(
        address payable _creator,
        string memory _title,
        string memory _description,
        uint256 _targetAmount,
        uint256 _deadline
    ) {
        creator = _creator;
        title = _title;
        description = _description;
        targetAmount = _targetAmount;
        deadline = _deadline;
    }

    /**
     * @dev Accept ETH donation. Reverts after deadline.
     */
    function donate() external payable notClosed {
        if (msg.value == 0) revert ZeroDonation();
        if (block.timestamp >= deadline) revert DeadlinePassed();

        if (contributions[msg.sender] == 0) {
            donors.push(msg.sender);
        }

        contributions[msg.sender] += msg.value;
        amountRaised += msg.value;

        emit DonationReceived(msg.sender, msg.value, amountRaised);
    }

    /**
     * @dev Creator withdraws funds after deadline if goal is met.
     * Uses checks-effects-interactions to prevent reentrancy.
     */
    function withdrawFunds() external onlyCreator {
        if (block.timestamp < deadline) revert DeadlineNotReached();
        if (amountRaised < targetAmount) revert GoalNotMet();
        if (withdrawn) revert AlreadyWithdrawn();

        withdrawn = true;
        closed = true;
        uint256 amount = amountRaised;

        (bool success, ) = creator.call{value: amount}("");
        require(success, "Transfer failed");

        emit FundsWithdrawn(creator, amount);
    }

    /**
     * @dev Donor claims refund after deadline if goal was NOT met.
     * Uses checks-effects-interactions to prevent reentrancy.
     */
    function claimRefund() external {
        if (block.timestamp < deadline) revert DeadlineNotReached();
        if (amountRaised >= targetAmount) revert GoalAlreadyMet();

        uint256 contributed = contributions[msg.sender];
        if (contributed == 0) revert NothingToRefund();

        // Effects before interaction
        contributions[msg.sender] = 0;
        amountRaised -= contributed;

        (bool success, ) = payable(msg.sender).call{value: contributed}("");
        require(success, "Refund failed");

        emit RefundClaimed(msg.sender, contributed);
    }

    /**
     * @dev Returns full campaign summary in one call (saves RPC round-trips)
     */
    function getCampaignDetails() external view returns (
        address _creator,
        string memory _title,
        string memory _description,
        uint256 _targetAmount,
        uint256 _deadline,
        uint256 _amountRaised,
        bool _withdrawn,
        bool _closed,
        uint256 _donorCount
    ) {
        return (
            creator,
            title,
            description,
            targetAmount,
            deadline,
            amountRaised,
            withdrawn,
            closed,
            donors.length
        );
    }

    function getDonors() external view returns (address[] memory) {
        return donors;
    }

    function getContribution(address donor) external view returns (uint256) {
        return contributions[donor];
    }

    receive() external payable {
        revert("Use donate()");
    }
}
