"use client";

import { createContext, useContext } from "react";
import type { WalletClient, PublicClient } from "viem";
import type { TurnkeyEthersSigner } from "@/utils/TurnkeyEthersAdapter";

export interface WalletContextType {
  eoaAddress: `0x${string}` | undefined;
  walletClient: WalletClient | null;
  publicClient: PublicClient | null;
  ethersSigner: TurnkeyEthersSigner | null;
  isReady: boolean;
  authenticated: boolean;
}

export const WalletContext = createContext<WalletContextType>({
  eoaAddress: undefined,
  walletClient: null,
  publicClient: null,
  ethersSigner: null,
  isReady: false,
  authenticated: false,
});

export function useWallet() {
  return useContext(WalletContext);
}
