# Deployment Guide

## Step-by-Step Deployment

### 1. Deploy Smart Contract

First, deploy your `EthRewardPool` contract to your chosen network.

**For Sepolia Testnet (Recommended for testing):**

```bash
# Using Hardhat
npx hardhat run scripts/deploy.js --network sepolia

# Or using Foundry
forge create --rpc-url $SEPOLIA_RPC_URL \
  --private-key $PRIVATE_KEY \
  --constructor-args 3600 1000000000000000 \
  src/EthRewardPool.sol:EthRewardPool
```

**Constructor Parameters:**
- `_roundDuration`: Duration in seconds (e.g., 3600 = 1 hour)
- `_minContribution`: Minimum contribution in wei (e.g., 0.001 ETH = 1000000000000000 wei)

**After deployment:**
1. Save the contract address
2. Verify the contract on Etherscan
3. Set up Chainlink Automation (optional but recommended)

### 2. Set Up Chainlink Automation

1. Go to https://automation.chain.link
2. Register new Upkeep
3. Choose "Custom logic" trigger
4. Enter your contract address
5. Fund with LINK tokens

### 3. Configure Your DApp

Update `lib/contract.ts`:

```typescript
export const CONTRACT_ADDRESS = '0xYourDeployedAddress';
```

Update `lib/wagmi.ts` with correct network:

```typescript
chains: [sepolia] // or mainnet, polygon, etc.
```

### 4. Get WalletConnect Project ID

1. Visit https://cloud.walletconnect.com
2. Create account/login
3. Create new project
4. Copy Project ID
5. Add to `.env.local`

### 5. Deploy Frontend

#### Option A: Vercel (Easiest)

1. Push code to GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo-url
git push -u origin main
```

2. Go to https://vercel.com
3. Click "New Project"
4. Import your GitHub repository
5. Add environment variables:
   - `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`
   - `NEXT_PUBLIC_CONTRACT_ADDRESS`
6. Click "Deploy"

#### Option B: Netlify

1. Build the project:
```bash
npm run build
```

2. Install Netlify CLI:
```bash
npm install -g netlify-cli
```

3. Deploy:
```bash
netlify deploy --prod
```

4. Set environment variables in Netlify dashboard

#### Option C: Self-Hosted (VPS/AWS/etc.)

1. Build the project:
```bash
npm run build
```

2. Copy files to server
3. Set up environment variables
4. Run with PM2 or similar:
```bash
npm install -g pm2
pm2 start npm --name "reward-pool" -- start
```

### 6. Post-Deployment Checklist

- [ ] Contract deployed and verified
- [ ] Contract address updated in dapp
- [ ] WalletConnect Project ID configured
- [ ] Frontend deployed and accessible
- [ ] Test wallet connection
- [ ] Test joining pool
- [ ] Test distribution (if round closed)
- [ ] Verify event listeners working
- [ ] Check mobile responsiveness
- [ ] Monitor for errors in browser console

### 7. Domain Setup (Optional)

#### For Vercel:
1. Go to project settings
2. Click "Domains"
3. Add your custom domain
4. Update DNS records as instructed

#### For Netlify:
1. Go to "Domain settings"
2. Add custom domain
3. Configure DNS

### 8. Monitoring

Set up monitoring for:
- Contract events (use Etherscan alerts)
- Frontend errors (use Vercel Analytics or Sentry)
- Gas prices for transactions
- Chainlink Automation upkeep balance

## Network-Specific Notes

### Ethereum Mainnet
- Higher gas costs
- Use production-grade randomness (Chainlink VRF)
- Thorough security audit recommended
- Consider insurance protocols

### Sepolia Testnet
- Get free testnet ETH from faucets
- Perfect for testing
- Lower stakes for learning
- Faster block times

### Polygon
- Lower gas fees
- Fast transactions
- Good for frequent rounds
- Bridge ETH from mainnet if needed

### Arbitrum/Optimism
- L2 solutions with lower fees
- Ethereum security
- Faster confirmations
- Good middle ground

## Security Best Practices

1. **Use Hardware Wallet** for contract ownership
2. **Enable Multi-sig** for admin functions (optional)
3. **Set up monitoring** for unusual activity
4. **Keep private keys secure** - never commit to git
5. **Use environment variables** for all sensitive data
6. **Implement rate limiting** if needed
7. **Regular security audits** for production

## Troubleshooting Deployment

### Contract Deployment Fails
- Check gas price and limit
- Verify network RPC URL
- Ensure wallet has enough ETH
- Check constructor parameters

### Frontend Build Fails
- Clear `.next` folder: `rm -rf .next`
- Delete node_modules: `rm -rf node_modules`
- Reinstall: `npm install`
- Check for TypeScript errors

### Connection Issues
- Verify network IDs match
- Check WalletConnect Project ID
- Ensure contract address is correct
- Try different RPC provider

## Updating Your DApp

To update after deployment:

1. Make changes locally
2. Test thoroughly
3. Commit to git:
```bash
git add .
git commit -m "Description of changes"
git push
```

4. Vercel/Netlify will auto-deploy from git

For contract updates (UUPS):
```solidity
// Deploy new implementation
// Call upgradeToAndCall on proxy
```

## Cost Estimates

### Smart Contract Deployment
- Ethereum Mainnet: ~$50-200 (varies with gas)
- Sepolia: Free (testnet)
- Polygon: ~$0.01-0.10

### Chainlink Automation
- Requires LINK tokens
- Depends on check frequency
- ~5-20 LINK for setup

### Frontend Hosting
- Vercel: Free tier available
- Netlify: Free tier available
- Self-hosted: VPS costs vary

## Need Help?

- Smart Contract: Review Solidity docs
- Frontend: Check Next.js docs
- Web3: See Wagmi documentation
- Wallet: RainbowKit guides

Good luck with your deployment! 🚀
