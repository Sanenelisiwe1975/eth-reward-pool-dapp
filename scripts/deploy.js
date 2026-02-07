const { ethers, upgrades } = require("hardhat");

async function main() {
  console.log("🚀 Starting deployment...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH\n");

  // Deployment parameters
  const ROUND_DURATION = 3600; // 1 hour in seconds
  const MIN_CONTRIBUTION = ethers.parseEther("0.001"); // 0.001 ETH

  console.log("Deployment Parameters:");
  console.log("- Round Duration:", ROUND_DURATION, "seconds (", ROUND_DURATION / 3600, "hours)");
  console.log("- Min Contribution:", ethers.formatEther(MIN_CONTRIBUTION), "ETH\n");

  // Get contract factory
  const EthRewardPool = await ethers.getContractFactory("EthRewardPool");

  console.log("Deploying EthRewardPool with UUPS proxy...");
  
  // Deploy upgradeable contract
  const ethRewardPool = await upgrades.deployProxy(
    EthRewardPool,
    [ROUND_DURATION, MIN_CONTRIBUTION],
    {
      initializer: "initialize",
      kind: "uups",
    }
  );

  await ethRewardPool.waitForDeployment();

  const proxyAddress = await ethRewardPool.getAddress();
  const implementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);

  console.log("\n✅ Deployment successful!\n");
  console.log("================================================");
  console.log("Proxy (EthRewardPool) deployed to:", proxyAddress);
  console.log("Implementation deployed to:", implementationAddress);
  console.log("================================================\n");

  // Verify initial state
  console.log("Verifying initial state:");
  const roundId = await ethRewardPool.roundId();
  const roundDuration = await ethRewardPool.roundDuration();
  const minContribution = await ethRewardPool.minContribution();
  const owner = await ethRewardPool.owner();

  console.log("- Round ID:", roundId.toString());
  console.log("- Round Duration:", roundDuration.toString(), "seconds");
  console.log("- Min Contribution:", ethers.formatEther(minContribution), "ETH");
  console.log("- Owner:", owner);
  console.log("- Deployer:", deployer.address);
  console.log("");

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    proxyAddress: proxyAddress,
    implementationAddress: implementationAddress,
    deployer: deployer.address,
    roundDuration: ROUND_DURATION,
    minContribution: MIN_CONTRIBUTION.toString(),
    timestamp: new Date().toISOString(),
  };

  console.log("💾 Deployment Info:");
  console.log(JSON.stringify(deploymentInfo, null, 2));
  console.log("");

  // Instructions
  console.log("📝 Next Steps:");
  console.log("1. Update lib/contract.ts with proxy address:", proxyAddress);
  console.log("2. Verify contract on Etherscan:");
  console.log("   npx hardhat verify --network", hre.network.name, proxyAddress);
  console.log("3. Set up Chainlink Automation at https://automation.chain.link");
  console.log("4. Fund the contract with ETH to start accepting participants");
  console.log("");

  return {
    proxy: proxyAddress,
    implementation: implementationAddress,
  };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });
