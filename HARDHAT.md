# Hardhat Deployment & Testing Guide

This guide covers deploying and testing the EthRewardPool smart contract using Hardhat.

## Prerequisites

- Node.js 18+ installed
- MetaMask or another wallet with a private key
- ETH for deployment (mainnet) or testnet ETH (Sepolia)
- RPC provider account (Alchemy, Infura, or QuickNode)

## Setup

### 1. Install Dependencies

```bash
npm install
```

This installs both frontend and Hardhat dependencies.

### 2. Configure Environment Variables

Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` and add:

```env
# Deployment private key (NEVER COMMIT THIS)
PRIVATE_KEY=0xYourPrivateKeyHere

# RPC URLs
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your-api-key
MAINNET_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/your-api-key

# For contract verification
ETHERSCAN_API_KEY=your_etherscan_api_key
```

**Getting RPC URLs:**
- Sign up at [Alchemy](https://www.alchemy.com/), [Infura](https://infura.io/), or [QuickNode](https://www.quicknode.com/)
- Create a new app/project
- Copy the HTTP endpoint URL

**Getting Etherscan API Key:**
- Sign up at [Etherscan](https://etherscan.io/)
- Go to API Keys section
- Create new API key

**Getting Private Key:**
- In MetaMask: Account Details → Show Private Key
- ⚠️ **NEVER share or commit this key!**

## Testing

### Run All Tests

```bash
npm test
# or
npx hardhat test
```

### Run Specific Test

```bash
npx hardhat test test/EthRewardPool.test.js
```

### Test with Gas Report

```bash
REPORT_GAS=true npx hardhat test
```

### Test Coverage

```bash
npx hardhat coverage
```

## Compilation

Compile the smart contracts:

```bash
npm run compile
# or
npx hardhat compile
```

This creates the ABI files in `artifacts/contracts/`.

## Local Development

### Start Local Hardhat Node

```bash
npm run node
# or
npx hardhat node
```

This starts a local Ethereum node at `http://127.0.0.1:8545` with 20 test accounts.

### Deploy to Local Network

In a new terminal:

```bash
npm run deploy:local
# or
npx hardhat run scripts/deploy.js --network localhost
```

### Testing Locally

1. Start local node: `npm run node`
2. Deploy contract: `npm run deploy:local`
3. Update `lib/contract.ts` with the deployed address
4. Update `lib/wagmi.ts` to use localhost:
```typescript
import { localhost } from 'wagmi/chains';
chains: [localhost]
```
5. Start frontend: `npm run dev`
6. Connect MetaMask to localhost:8545

## Testnet Deployment (Sepolia)

### 1. Get Sepolia ETH

Get free testnet ETH from faucets:
- [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)
- [Infura Sepolia Faucet](https://www.infura.io/faucet/sepolia)

### 2. Deploy to Sepolia

```bash
npm run deploy:sepolia
# or
npx hardhat run scripts/deploy.js --network sepolia
```

**Expected Output:**
```
🚀 Starting deployment...
Deploying contracts with account: 0x...
Account balance: 0.5 ETH

Deployment Parameters:
- Round Duration: 3600 seconds (1 hours)
- Min Contribution: 0.001 ETH

✅ Deployment successful!
Proxy (EthRewardPool) deployed to: 0x...
Implementation deployed to: 0x...
```

### 3. Verify on Etherscan

```bash
npx hardhat verify --network sepolia <PROXY_ADDRESS>
```

Or verify manually:
1. Go to Sepolia Etherscan
2. Find your contract address
3. Click "Contract" → "Verify and Publish"
4. Select "Solidity (Single file)"
5. Upload flattened contract

### 4. Update Frontend

Edit `lib/contract.ts`:
```typescript
export const CONTRACT_ADDRESS = '0xYourDeployedProxyAddress';
```

## Mainnet Deployment

⚠️ **WARNING: Deploying to mainnet costs real money!**

### Pre-Deployment Checklist

- [ ] Contract thoroughly tested on testnet
- [ ] Security audit completed (recommended)
- [ ] Sufficient ETH for gas (~0.05-0.1 ETH recommended)
- [ ] Chainlink Automation setup planned
- [ ] Emergency procedures in place
- [ ] Multi-sig wallet for owner (recommended)

### Deploy to Mainnet

```bash
npm run deploy:mainnet
# or
npx hardhat run scripts/deploy.js --network mainnet
```

### Verify on Etherscan

```bash
npx hardhat verify --network mainnet <PROXY_ADDRESS>
```

## Contract Upgrades (UUPS)

The contract is upgradeable using the UUPS pattern.

### Deploy New Implementation

1. Make changes to `contracts/EthRewardPool.sol`
2. Increment version in `version()` function
3. Run upgrade script:

```bash
PROXY_ADDRESS=0xYourProxyAddress npx hardhat run scripts/upgrade.js --network sepolia
```

**Expected Output:**
```
🔄 Starting contract upgrade...
Proxy Address: 0x...
Current Implementation: 0x...

✅ Upgrade successful!
New Implementation: 0x...
```

### Testing Upgrades Locally

```bash
# Start local node
npx hardhat node

# In new terminal, deploy
npx hardhat run scripts/deploy.js --network localhost

# Make contract changes
# Run upgrade
PROXY_ADDRESS=0x... npx hardhat run scripts/upgrade.js --network localhost
```

## Useful Commands

### Hardhat Console

Interact with deployed contract:

```bash
npx hardhat console --network sepolia
```

Example usage:
```javascript
const EthRewardPool = await ethers.getContractFactory("EthRewardPool");
const pool = await EthRewardPool.attach("0xYourProxyAddress");

const roundId = await pool.roundId();
console.log("Round ID:", roundId.toString());

const balance = await pool.getPoolBalance();
console.log("Balance:", ethers.formatEther(balance), "ETH");
```

### Clean Build Artifacts

```bash
npx hardhat clean
```

### Check Contract Size

```bash
npx hardhat size-contracts
```

## Deployment Parameters

You can customize deployment parameters in `scripts/deploy.js`:

```javascript
const ROUND_DURATION = 3600; // 1 hour in seconds
const MIN_CONTRIBUTION = ethers.parseEther("0.001"); // 0.001 ETH
```

Common durations:
- 1 hour: `3600`
- 6 hours: `21600`
- 12 hours: `43200`
- 24 hours: `86400`
- 7 days: `604800`

## Post-Deployment Steps

### 1. Set Up Chainlink Automation

1. Go to [Chainlink Automation](https://automation.chain.link)
2. Connect wallet
3. Register new Upkeep
4. Select "Custom logic"
5. Enter your proxy contract address
6. Fund with LINK tokens
7. Configure check interval (recommended: 5 minutes)

### 2. Update Frontend

```typescript
// lib/contract.ts
export const CONTRACT_ADDRESS = '0xYourProxyAddress';

// lib/wagmi.ts
import { sepolia } from 'wagmi/chains';
chains: [sepolia] // Match your deployment network
```

### 3. Test Everything

- [ ] Connect wallet to dapp
- [ ] Join pool with minimum contribution
- [ ] Wait for round to end
- [ ] Trigger distribution
- [ ] Verify winner receives funds
- [ ] Check new round starts

## Troubleshooting

### "Insufficient funds for gas"
- Add more ETH to deployer wallet
- Check gas price on [ETH Gas Station](https://ethgasstation.info/)

### "Nonce too high"
- Reset MetaMask account: Settings → Advanced → Reset Account

### "Contract verification failed"
- Ensure constructor arguments match deployment
- Use `--constructor-args` flag
- Try manual verification on Etherscan

### "Cannot find module '@openzeppelin/contracts-upgradeable'"
- Run `npm install`
- Check package.json has correct dependencies

### Deployment succeeds but contract doesn't work
- Verify you're using the PROXY address, not implementation
- Check network matches in frontend config
- Ensure ABI is up to date

## Gas Optimization Tips

- Deploy during low network usage (weekends, late night UTC)
- Use [ETH Gas Station](https://ethgasstation.info/) to monitor prices
- Consider Layer 2 solutions (Polygon, Arbitrum) for lower fees

## Security Best Practices

1. **Never commit private keys** - Use `.env` and `.gitignore`
2. **Use hardware wallet** for mainnet deployments
3. **Test exhaustively** on testnet before mainnet
4. **Get security audit** for production contracts
5. **Implement timelock** for critical functions
6. **Use multi-sig wallet** for contract ownership
7. **Monitor contract** for unusual activity
8. **Have emergency plan** ready

## Additional Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [OpenZeppelin Upgrades](https://docs.openzeppelin.com/upgrades-plugins/1.x/)
- [Chainlink Automation](https://docs.chain.link/chainlink-automation)
- [Etherscan Verification](https://etherscan.io/verifyContract)

## Support

For issues:
- Check Hardhat logs for detailed errors
- Review test output for contract issues
- Verify environment variables are set correctly
- Check network connectivity to RPC provider

Happy deploying! 🚀
