const { ethers, upgrades } = require("hardhat");

async function main() {
  console.log("🔄 Starting contract upgrade...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Upgrading with account:", deployer.address);

  // IMPORTANT: Replace with your deployed proxy address
  const PROXY_ADDRESS = process.env.PROXY_ADDRESS || "0xYourProxyAddressHere";

  if (PROXY_ADDRESS === "0xYourProxyAddressHere") {
    console.error("❌ Error: Please set PROXY_ADDRESS environment variable");
    console.log("Example: PROXY_ADDRESS=0x123... npx hardhat run scripts/upgrade.js --network sepolia");
    process.exit(1);
  }

  console.log("Proxy Address:", PROXY_ADDRESS);
  
  // Get current implementation
  const currentImplementation = await upgrades.erc1967.getImplementationAddress(PROXY_ADDRESS);
  console.log("Current Implementation:", currentImplementation, "\n");

  // Get new contract factory
  const EthRewardPoolV2 = await ethers.getContractFactory("EthRewardPool");

  console.log("Upgrading EthRewardPool...");
  
  // Upgrade the contract
  const upgraded = await upgrades.upgradeProxy(PROXY_ADDRESS, EthRewardPoolV2);
  await upgraded.waitForDeployment();

  const newImplementation = await upgrades.erc1967.getImplementationAddress(PROXY_ADDRESS);

  console.log("\n✅ Upgrade successful!\n");
  console.log("================================================");
  console.log("Proxy Address:", PROXY_ADDRESS);
  console.log("Old Implementation:", currentImplementation);
  console.log("New Implementation:", newImplementation);
  console.log("================================================\n");

  // Verify state is preserved
  console.log("Verifying state preservation:");
  const contract = await ethers.getContractAt("EthRewardPool", PROXY_ADDRESS);
  
  const roundId = await contract.roundId();
  const owner = await contract.owner();
  const version = await contract.version();

  console.log("- Round ID:", roundId.toString());
  console.log("- Owner:", owner);
  console.log("- Version:", version);
  console.log("");

  console.log("📝 Next Steps:");
  console.log("1. Verify new implementation on Etherscan:");
  console.log("   npx hardhat verify --network", hre.network.name, newImplementation);
  console.log("2. Test contract functionality");
  console.log("3. Update frontend if ABI changed");
  console.log("");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Upgrade failed:");
    console.error(error);
    process.exit(1);
  });
