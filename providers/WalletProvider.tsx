"use client";

import { useState, useEffect, ReactNode } from "react";
import {
  createWalletClient,
  createPublicClient,
  http,
  type WalletClient,
} from "viem";
import {
  TurnkeyProvider,
  useTurnkey,
  AuthState,
} from "@turnkey/react-wallet-kit";
import { providers } from "ethers";
import { createAccount } from "@turnkey/viem";
import { TurnkeyEthersSigner } from "@/utils/TurnkeyEthersAdapter";
import { POLYGON_RPC_URL } from "@/constants/polymarket";
import { polygon } from "viem/chains";
import { WalletContext } from "@/providers/WalletContext";

const publicClient = createPublicClient({
  chain: polygon,
  transport: http(POLYGON_RPC_URL),
});

const turnkeyConfig = {
  organizationId: process.env.NEXT_PUBLIC_TURNKEY_ORGANIZATION_ID!,
  authProxyConfigId: process.env.NEXT_PUBLIC_TURNKEY_AUTH_PROXY_CONFIG_ID!,
  autoRefreshManagedState: true,
  auth: {
    createSuborgParams: {
      emailOtpAuth: {
        customWallet: {
          walletName: "Default Wallet",
          walletAccounts: [
            {
              curve: "CURVE_SECP256K1" as const,
              pathFormat: "PATH_FORMAT_BIP32" as const,
              path: "m/44'/60'/0'/0/0",
              addressFormat: "ADDRESS_FORMAT_ETHEREUM" as const,
            },
          ],
        },
      },
    },
  },
};

function WalletContextProvider({ children }: { children: ReactNode }) {
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null);
  const [eoaAddress, setEoaAddress] = useState<`0x${string}` | undefined>(
    undefined
  );
  const [ethersSigner, setEthersSigner] = useState<TurnkeyEthersSigner | null>(
    null
  );

  const { authState, wallets, httpClient, session, user, refreshWallets } = useTurnkey();
  const authenticated = authState === AuthState.Authenticated;
  
  useEffect(() => {
    async function init() {
      if (!authenticated || !httpClient || !session) {
        setWalletClient(null);
        setEthersSigner(null);
        setEoaAddress(undefined);
        return;
      }
  
      try {
        const wallet = wallets.find((w: any) => w.source === "embedded");
        if (!wallet) return;
  
        const account = wallet.accounts?.find((acc: any) =>
          acc.address?.startsWith("0x")
        );
        if (!account?.address) return;
  
        const address = account.address as `0x${string}`;
        setEoaAddress(address);
  
        const client = createWalletClient({
          account: await createAccount({
            client: httpClient,
            organizationId: session.organizationId,
            signWith: address,
            ethereumAddress: address,
          }),
          chain: polygon,
          transport: http(POLYGON_RPC_URL),
        });
        setWalletClient(client);
  
        const ethersProvider = new providers.JsonRpcProvider(POLYGON_RPC_URL);
        await ethersProvider.ready;
        setEthersSigner(new TurnkeyEthersSigner(client, ethersProvider));
      } catch (err) {
        console.error("Failed to initialize wallet client:", err);
        setWalletClient(null);
        setEthersSigner(null);
        setEoaAddress(undefined);
      }
    }
    init();
  }, [authenticated, wallets, httpClient, session]);

  return (
    <WalletContext.Provider
      value={{
        eoaAddress,
        walletClient,
        publicClient,
        ethersSigner: ethersSigner,
        isReady: authenticated && !!walletClient && !!eoaAddress,
        authenticated,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export default function Provider({ children }: { children: ReactNode }) {
  return (
    <TurnkeyProvider
      config={turnkeyConfig}
      callbacks={{
        onError: (error) => console.error("Turnkey error:", error),
      }}
    >
      <WalletContextProvider>{children}</WalletContextProvider>
    </TurnkeyProvider>
  );
}
