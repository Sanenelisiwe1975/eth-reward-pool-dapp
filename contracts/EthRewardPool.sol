// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "@openzeppelin/contracts-upgradeable/utils/ReentrancyGuardUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

import "@chainlink/contracts/src/v0.8/automation/interfaces/AutomationCompatibleInterface.sol";

/**
 * @title EthRewardPool
 * @notice Upgradeable reward pool contract with automated reward distribution
 * @dev Uses UUPS proxy pattern and Chainlink Automation
 */
contract EthRewardPool is
    Initializable,
    ReentrancyGuardUpgradeable,
    OwnableUpgradeable,
    UUPSUpgradeable,
    AutomationCompatibleInterface
{
    // State

    uint256 public roundId;
    uint256 public roundStart;
    uint256 public roundDuration;
    uint256 public minContribution;

    address payable[] public participants;
    mapping(address => bool) public hasJoined;
    mapping(uint256 => address payable) public rewardHistory;
    mapping(uint256 => uint256) public rewardAmounts;

    // Events

    event ParticipantJoined(address indexed participant, uint256 amount, uint256 roundId);
    event RewardDistributed(address indexed recipient, uint256 amount, uint256 roundId);
    event NewRoundStarted(uint256 roundId, uint256 timestamp);
    event RoundDurationUpdated(uint256 oldDuration, uint256 newDuration);
    event MinContributionUpdated(uint256 oldMin, uint256 newMin);
    event AutoDistributionTriggered(uint256 roundId, uint256 timestamp);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @notice Initializes the upgradeable contract
     * @param _roundDuration Duration of each round in seconds
     * @param _minContribution Minimum contribution in wei
     */
    function initialize(
        uint256 _roundDuration,
        uint256 _minContribution
    ) public initializer {
        __ReentrancyGuard_init();
        __Ownable_init(msg.sender); // OZ v5 requires explicit owner
        __UUPSUpgradeable_init();

        require(_roundDuration > 0, "Invalid duration");
        require(_minContribution > 0, "Invalid minimum");

        roundDuration = _roundDuration;
        minContribution = _minContribution;
        roundId = 1;
        roundStart = block.timestamp;

        emit NewRoundStarted(roundId, block.timestamp);
    }

    // UUPS

    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyOwner
    {}

    //Modifiers

    modifier roundOpen() {
        require(block.timestamp < roundStart + roundDuration, "Round closed");
        _;
    }

    // Core Logic

    function joinPool() external payable roundOpen nonReentrant {
        require(!hasJoined[msg.sender], "Already joined");
        require(msg.value >= minContribution, "Below minimum");

        participants.push(payable(msg.sender));
        hasJoined[msg.sender] = true;

        emit ParticipantJoined(msg.sender, msg.value, roundId);
    }

    //Chainlink Automation

    function checkUpkeep(bytes calldata)
        external
        view
        override
        returns (bool upkeepNeeded, bytes memory performData)
    {
        upkeepNeeded =
            block.timestamp >= roundStart + roundDuration &&
            participants.length > 0;

        performData = "";
    }

    function performUpkeep(bytes calldata) external override {
        require(block.timestamp >= roundStart + roundDuration, "Round active");
        require(participants.length > 0, "No participants");

        emit AutoDistributionTriggered(roundId, block.timestamp);
        _distributeReward();
    }

    //Distribution

    function distributeReward() external nonReentrant {
        require(block.timestamp >= roundStart + roundDuration, "Round active");
        require(participants.length > 0, "No participants");

        _distributeReward();
    }

    function _distributeReward() internal {
        uint256 index = _random() % participants.length;
        address payable winner = participants[index];
        uint256 prize = address(this).balance;

        rewardHistory[roundId] = winner;
        rewardAmounts[roundId] = prize;

        (bool success, ) = winner.call{value: prize}("");
        require(success, "Transfer failed");

        emit RewardDistributed(winner, prize, roundId);
        _resetRound();
    }

    function _resetRound() internal {
        for (uint256 i = 0; i < participants.length; i++) {
            hasJoined[participants[i]] = false;
        }

        delete participants;

        roundStart = block.timestamp;
        roundId++;

        emit NewRoundStarted(roundId, block.timestamp);
    }

    //Randomness

    /**
     * @dev NOT cryptographically secure (demo/testing only)
     */
    function _random() internal view returns (uint256) {
        return uint256(
            keccak256(
                abi.encodePacked(
                    block.prevrandao,
                    block.timestamp,
                    participants.length,
                    roundId
                )
            )
        );
    }

    //Views

    function getParticipants() external view returns (address payable[] memory) {
        return participants;
    }

    function getPoolBalance() external view returns (uint256) {
        return address(this).balance;
    }

    function getRewardRecipient(uint256 _roundId)
        external
        view
        returns (address payable)
    {
        return rewardHistory[_roundId];
    }

    function getRewardAmount(uint256 _roundId)
        external
        view
        returns (uint256)
    {
        return rewardAmounts[_roundId];
    }

    function isRoundOpen() external view returns (bool) {
        return block.timestamp < roundStart + roundDuration;
    }

    function getTimeRemaining() external view returns (uint256) {
        uint256 end = roundStart + roundDuration;
        return block.timestamp >= end ? 0 : end - block.timestamp;
    }

    function getRoundDuration() external view returns (uint256) {
        return roundDuration;
    }

    function getMinContribution() external view returns (uint256) {
        return minContribution;
    }

    // Admin

    function setRoundDuration(uint256 _newDuration) external onlyOwner {
        require(_newDuration > 0 && _newDuration <= 7 days, "Invalid duration");

        uint256 old = roundDuration;
        roundDuration = _newDuration;

        emit RoundDurationUpdated(old, _newDuration);
    }

    function setMinContribution(uint256 _newMin) external onlyOwner {
        require(_newMin > 0, "Invalid minimum");

        uint256 old = minContribution;
        minContribution = _newMin;

        emit MinContributionUpdated(old, _newMin);
    }

    function emergencyEndRound() external onlyOwner nonReentrant {
        require(participants.length > 0, "No participants");

        uint256 balance = address(this).balance;
        uint256 refund = balance / participants.length;

        for (uint256 i = 0; i < participants.length; i++) {
            (bool success, ) = participants[i].call{value: refund}("");
            require(success, "Refund failed");
        }

        _resetRound();
    }

    function version() external pure returns (string memory) {
        return "2.0.0";
    }

    receive() external payable {}

    // storage
    uint256[50] private __gap;
}
