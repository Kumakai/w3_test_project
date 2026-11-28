import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Deploys KumaToken with 100,000 KUMA minted to the deployer.
export default buildModule("KumaTokenModule", (m) => {
  const owner = m.getAccount(0);
  const initialSupply = m.getParameter("initialSupply", 100_000n * 10n ** 18n);

  const token = m.contract("KumaToken", [owner, initialSupply]);

  return { token };
});
