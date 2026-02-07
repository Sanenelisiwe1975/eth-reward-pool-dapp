# ETH Reward Pool DApp

A decentralized application for interacting with the EthRewardPool smart contract. Built with Next.js, TypeScript, Wagmi, and RainbowKit.

## Features

- 🎲 **Join reward pool rounds** with ETH contributions
- 👥 **View live participants** and pool balance
- ⏱️ **Real-time countdown timer** for round end
- 🎁 **Automated reward distribution** via Chainlink Automation
- 🔔 **Event notifications** for joins, wins, and new rounds
- 💼 **Wallet connection** via RainbowKit (supports MetaMask, WalletConnect, Coinbase Wallet, etc.)
- 📱 **Responsive design** with retro-futuristic aesthetics
- 🔧 **Hardhat integration** for contract deployment and testing
- ⬆️ **Upgradeable contract** using UUPS proxy pattern

## Tech Stack

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Wagmi v2** - React hooks for Ethereum
- **Viem** - TypeScript Ethereum library
- **RainbowKit** - Wallet connection UI
- **TailwindCSS** - Styling

## Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- A deployed EthRewardPool contract (or deploy using Hardhat - see below)
- MetaMask or another Web3 wallet

## Quick Start

### Option 1: Deploy Contract with Hardhat (Recommended)

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your private key and RPC URLs

# Run tests
npm test

# Deploy to Sepolia testnet
npm run deploy:sepolia

# Update lib/contract.ts with deployed address
# Then start frontend
npm run dev
```

📖 **See [HARDHAT.md](HARDHAT.md) for complete deployment guide**

### Option 2: Connect to Existing Contract

If you already have a deployed contract, skip to [Setup Instructions](#setup-instructions) below.

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Then edit `.env.local`:

```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourDeployedContractAddress
```

**Get a WalletConnect Project ID:**
1. Go to https://cloud.walletconnect.com
2. Sign up/login
3. Create a new project
4. Copy the Project ID

### 3. Update Contract Configuration

Edit `lib/contract.ts`:

```typescript
export const CONTRACT_ADDRESS = '0xYourDeployedContractAddress';
```

Make sure the `CONTRACT_ABI` matches your deployed contract.

### 4. Configure Network

Edit `lib/wagmi.ts` to set your desired networks:

```typescript
import { sepolia, mainnet, goerli } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'ETH Reward Pool',
  projectId: 'YOUR_PROJECT_ID',
  chains: [sepolia], // Change to your network
  ssr: true,
});
```

### 5. Run Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Contract Integration

The dapp connects to your EthRewardPool contract with the following features:

### Read Functions
- `getPoolBalance()` - Display current pool balance
- `getParticipants()` - Show all participants
- `isRoundOpen()` - Check if round is active
- `getTimeRemaining()` - Display countdown timer
- `roundId` - Current round number
- `minContribution` - Minimum entry amount
- `hasJoined(address)` - Check if user joined

### Write Functions
- `joinPool()` - Join current round with ETH
- `distributeReward()` - Manually trigger distribution (when round closed)

### Events Watched
- `ParticipantJoined` - Updates UI when someone joins
- `RewardDistributed` - Shows winner notification
- `NewRoundStarted` - Refreshes for new round

## Project Structure

```
eth-reward-pool-dapp/
├── app/
│   ├── globals.css          # Global styles with custom theme
│   ├── layout.tsx            # Root layout with providers
│   ├── page.tsx              # Main dapp page
│   └── providers.tsx         # Wagmi/RainbowKit setup
├── lib/
│   ├── contract.ts           # Contract ABI and address
│   └── wagmi.ts              # Wagmi configuration
├── contracts/
│   └── EthRewardPool.sol     # Smart contract source
├── scripts/
│   ├── deploy.js             # Hardhat deployment script
│   └── upgrade.js            # Contract upgrade script
├── test/
│   └── EthRewardPool.test.js # Contract tests
├── hardhat.config.js         # Hardhat configuration
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── next.config.js
```

## Documentation

- **[HARDHAT.md](HARDHAT.md)** - Complete guide for contract deployment and testing
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Frontend deployment guide
- **README.md** (this file) - Overview and setup

## Customization

### Change Theme Colors

Edit CSS variables in `app/globals.css`:

```css
:root {
  --bg-primary: #0a0a0f;
  --accent-primary: #00ff88;
  --accent-secondary: #00ccff;
  /* ... */
}
```

### Add More Networks

Update `lib/wagmi.ts`:

```typescript
import { sepolia, mainnet, polygon, arbitrum } from 'wagmi/chains';

chains: [sepolia, polygon, arbitrum]
```

### Modify Contract Functions

Add new read/write functions in `app/page.tsx`:

```typescript
const { data: newData } = useReadContract({
  address: CONTRACT_ADDRESS as `0x${string}`,
  abi: CONTRACT_ABI,
  functionName: 'yourFunction',
});
```

## Building for Production

```bash
npm run build
npm run start
```

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Other Platforms
- Netlify
- AWS Amplify
- Cloudflare Pages

Make sure to set environment variables in your deployment platform.

## Smart Contract Notes

### For Testing
- Deploy contract to Sepolia testnet
- Get test ETH from https://sepoliafaucet.com
- Set up Chainlink Automation on Sepolia

### For Production
- Deploy to Ethereum mainnet
- Register with Chainlink Automation
- Thoroughly test on testnet first
- Consider adding emergency pause functionality

## Security Considerations

⚠️ **Important Notes:**
- The `_random()` function in the contract is NOT cryptographically secure
- For production, use Chainlink VRF for true randomness
- Always test thoroughly on testnet before mainnet deployment
- Consider adding access controls and pause mechanisms
- Review and audit all smart contract code

## Troubleshooting

### "Cannot read properties of undefined"
- Ensure contract is deployed and address is correct
- Check you're on the correct network
- Verify ABI matches deployed contract

### Wallet Connection Issues
- Clear browser cache
- Try different wallet
- Check WalletConnect Project ID is valid

### Transaction Failures
- Ensure sufficient ETH for gas + contribution
- Check round is still open
- Verify you haven't already joined

### Contract Not Found
- Double-check CONTRACT_ADDRESS in lib/contract.ts
- Ensure you're connected to the correct network
- Verify contract is deployed on that network

## License

MIT

## Support

For issues with:
- **Smart Contract**: Review the Solidity code
- **Frontend**: Check console logs and browser dev tools
- **Wallet Connection**: Verify WalletConnect setup

---

Built with ❤️ using Next.js and Web3 technologies
