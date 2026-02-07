'use client';

import { useState, useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt, useWatchContractEvent } from 'wagmi';
import { formatEther, parseEther } from 'viem';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '@/lib/contract';

export default function Home() {
  const { address, isConnected } = useAccount();
  const [contributionAmount, setContributionAmount] = useState('0.01');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Contract reads
  const { data: poolBalance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'getPoolBalance',
  });

  const { data: participants, refetch: refetchParticipants } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'getParticipants',
  });

  const { data: isRoundOpen, refetch: refetchRoundStatus } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'isRoundOpen',
  });

  const { data: timeRemaining, refetch: refetchTime } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'getTimeRemaining',
  });

  const { data: roundId } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'roundId',
  });

  const { data: minContribution } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'minContribution',
  });

  const { data: hasJoined, refetch: refetchHasJoined } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    functionName: 'hasJoined',
    args: address ? [address] : undefined,
  });

  // Contract writes
  const { writeContract: joinPool, data: joinHash } = useWriteContract();
  const { writeContract: distribute, data: distributeHash } = useWriteContract();

  const { isLoading: isJoining, isSuccess: joinSuccess } = useWaitForTransactionReceipt({
    hash: joinHash,
  });

  const { isLoading: isDistributing, isSuccess: distributeSuccess } = useWaitForTransactionReceipt({
    hash: distributeHash,
  });

  // Watch for events
  useWatchContractEvent({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    eventName: 'ParticipantJoined',
    onLogs: () => {
      refetchBalance();
      refetchParticipants();
      refetchHasJoined();
      showNotification('New participant joined!', 'success');
    },
  });

  useWatchContractEvent({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    eventName: 'RewardDistributed',
    onLogs: (logs) => {
      const log = logs[0];
      if (log && log.args.recipient === address) {
        showNotification(`You won ${formatEther(log.args.amount || 0n)} ETH!`, 'success');
      }
      refetchBalance();
      refetchParticipants();
      refetchRoundStatus();
      refetchHasJoined();
    },
  });

  useWatchContractEvent({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: CONTRACT_ABI,
    eventName: 'NewRoundStarted',
    onLogs: () => {
      refetchBalance();
      refetchParticipants();
      refetchRoundStatus();
      refetchTime();
      showNotification('New round started!', 'success');
    },
  });

  // Auto-refresh timer
  useEffect(() => {
    const interval = setInterval(() => {
      refetchTime();
    }, 1000);
    return () => clearInterval(interval);
  }, [refetchTime]);

  // Success handlers
  useEffect(() => {
    if (joinSuccess) {
      showNotification('Successfully joined the pool!', 'success');
    }
  }, [joinSuccess]);

  useEffect(() => {
    if (distributeSuccess) {
      showNotification('Reward distributed!', 'success');
    }
  }, [distributeSuccess]);

  const handleJoinPool = () => {
    try {
      joinPool({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: CONTRACT_ABI,
        functionName: 'joinPool',
        value: parseEther(contributionAmount),
      });
    } catch (error) {
      showNotification('Transaction failed', 'error');
    }
  };

  const handleDistribute = () => {
    try {
      distribute({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: CONTRACT_ABI,
        functionName: 'distributeReward',
      });
    } catch (error) {
      showNotification('Transaction failed', 'error');
    }
  };

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const formatTime = (seconds: bigint) => {
    const num = Number(seconds);
    const hours = Math.floor(num / 3600);
    const minutes = Math.floor((num % 3600) / 60);
    const secs = num % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <main className="min-h-screen relative" style={{ paddingTop: '40px' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex justify-between items-center mb-16 animate-slide-up">
          <div>
            <h1 className="text-5xl md:text-6xl mb-2 glow-text">ETH Reward Pool</h1>
            <p className="text-xl text-secondary serif-font">Decentralized • Transparent • Automated</p>
          </div>
          <ConnectButton />
        </header>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Pool Stats */}
          <div className="lg:col-span-2 space-y-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="card-gradient rounded-2xl p-8">
              <h2 className="text-3xl mb-6">Round #{roundId?.toString() || '0'}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="stat-card">
                  <p className="text-sm text-secondary mb-2 pixel-font">POOL BALANCE</p>
                  <p className="text-4xl font-bold pixel-font">{poolBalance ? formatEther(poolBalance) : '0'} ETH</p>
                </div>
                
                <div className="stat-card">
                  <p className="text-sm text-secondary mb-2 pixel-font">PARTICIPANTS</p>
                  <p className="text-4xl font-bold pixel-font">{participants?.length || 0}</p>
                </div>
              </div>

              {/* Timer */}
              <div className="bg-secondary/30 rounded-xl p-6 border border-border text-center">
                <p className="text-sm text-secondary mb-3 pixel-font">TIME REMAINING</p>
                <div className="timer-display">
                  {timeRemaining ? formatTime(timeRemaining) : '00:00:00'}
                </div>
                <div className="mt-4">
                  {isRoundOpen ? (
                    <span className="inline-flex items-center px-4 py-2 rounded-full bg-accent-primary/20 text-accent-primary pixel-font text-sm">
                      <span className="w-2 h-2 bg-accent-primary rounded-full mr-2 animate-pulse-glow"></span>
                      ROUND OPEN
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-4 py-2 rounded-full bg-accent-danger/20 text-accent-danger pixel-font text-sm">
                      <span className="w-2 h-2 bg-accent-danger rounded-full mr-2"></span>
                      ROUND CLOSED
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Participants List */}
            <div className="card-gradient rounded-2xl p-8">
              <h3 className="text-2xl mb-4">Participants</h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {participants && participants.length > 0 ? (
                  participants.map((participant, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 bg-secondary/30 rounded-lg p-4 border border-border hover:border-accent-primary transition-all"
                    >
                      <div className="participant-avatar">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="pixel-font text-sm text-secondary">Participant #{index + 1}</p>
                        <p className="font-mono text-sm">
                          {participant.slice(0, 6)}...{participant.slice(-4)}
                        </p>
                      </div>
                      {participant.toLowerCase() === address?.toLowerCase() && (
                        <span className="px-3 py-1 bg-accent-primary/20 text-accent-primary rounded pixel-font text-xs">
                          YOU
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-secondary serif-font">
                    <p className="text-lg">No participants yet</p>
                    <p className="text-sm mt-2">Be the first to join!</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Panel */}
          <div className="space-y-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <div className="card-gradient rounded-2xl p-8 sticky top-8">
              <h3 className="text-2xl mb-6">Actions</h3>
              
              {isConnected ? (
                <>
                  {/* Join Pool */}
                  <div className="mb-6">
                    <label className="block text-sm text-secondary mb-3 pixel-font">
                      CONTRIBUTION AMOUNT (ETH)
                    </label>
                    <input
                      type="number"
                      value={contributionAmount}
                      onChange={(e) => setContributionAmount(e.target.value)}
                      step="0.001"
                      min={minContribution ? formatEther(minContribution) : '0'}
                      disabled={!isRoundOpen || hasJoined}
                    />
                    {minContribution && (
                      <p className="text-xs text-secondary mt-2 serif-font">
                        Minimum: {formatEther(minContribution)} ETH
                      </p>
                    )}
                  </div>

                  <button
                    onClick={handleJoinPool}
                    disabled={!isRoundOpen || hasJoined || isJoining}
                    className="btn-primary w-full mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isJoining ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="loading-spinner"></span>
                        Joining...
                      </span>
                    ) : hasJoined ? (
                      'Already Joined'
                    ) : !isRoundOpen ? (
                      'Round Closed'
                    ) : (
                      'Join Pool'
                    )}
                  </button>

                  {/* Distribute Reward */}
                  {!isRoundOpen && (
                    <button
                      onClick={handleDistribute}
                      disabled={isDistributing}
                      className="btn-secondary w-full"
                    >
                      {isDistributing ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="loading-spinner"></span>
                          Distributing...
                        </span>
                      ) : (
                        'Distribute Reward'
                      )}
                    </button>
                  )}

                  {/* User Status */}
                  <div className="mt-8 pt-6 border-t border-border">
                    <p className="text-sm text-secondary mb-2 pixel-font">YOUR STATUS</p>
                    {hasJoined ? (
                      <div className="flex items-center gap-2 text-accent-primary">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="pixel-font">Participating in Round #{roundId?.toString()}</span>
                      </div>
                    ) : (
                      <p className="text-secondary serif-font">Not participating</p>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-secondary serif-font mb-4">Connect your wallet to participate</p>
                  <ConnectButton />
                </div>
              )}
            </div>

            {/* Info Card */}
            <div className="card-gradient rounded-2xl p-6">
              <h4 className="text-lg mb-4 pixel-font">How It Works</h4>
              <ul className="space-y-3 text-sm serif-font text-secondary">
                <li className="flex items-start gap-2">
                  <span className="text-accent-primary mt-1">→</span>
                  <span>Join the pool by contributing ETH during an open round</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-primary mt-1">→</span>
                  <span>When the round ends, one random participant wins the entire pool</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-primary mt-1">→</span>
                  <span>Automated distribution via Chainlink Automation</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-primary mt-1">→</span>
                  <span>New round starts automatically after distribution</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className={`toast ${notification.type === 'success' ? 'border-accent-primary' : 'border-accent-danger'}`}>
          <div className="flex items-center gap-3">
            {notification.type === 'success' ? (
              <svg className="w-5 h-5 text-accent-primary" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-accent-danger" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
            <p>{notification.message}</p>
          </div>
        </div>
      )}
    </main>
  );
}
