import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia, mainnet } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'ETH Reward Pool',
  projectId: 'YOUR_WALLETCONNECT_PROJECT_ID', // Get free project ID from cloud.walletconnect.com
  chains: [sepolia, mainnet],
  ssr: true,
});
