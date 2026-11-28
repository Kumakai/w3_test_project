import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

const ONE = 10n ** 18n;
const INITIAL = 100_000n * ONE;
const MAX = 1_000_000n * ONE;

async function deploy() {
  const [owner, alice, bob] = await ethers.getSigners();
  const token = await ethers.deployContract("KumaToken", [owner.address, INITIAL]);
  return { token, owner, alice, bob };
}

describe("KumaToken", function () {
  it("has the right name, symbol and decimals", async function () {
    const { token } = await deploy();
    expect(await token.name()).to.equal("Kuma Token");
    expect(await token.symbol()).to.equal("KUMA");
    expect(await token.decimals()).to.equal(18n);
  });

  it("mints the initial supply to the owner", async function () {
    const { token, owner } = await deploy();
    expect(await token.totalSupply()).to.equal(INITIAL);
    expect(await token.balanceOf(owner.address)).to.equal(INITIAL);
    expect(await token.owner()).to.equal(owner.address);
  });

  it("transfers tokens and emits Transfer", async function () {
    const { token, owner, alice } = await deploy();
    await expect(token.transfer(alice.address, 50n * ONE))
      .to.emit(token, "Transfer")
      .withArgs(owner.address, alice.address, 50n * ONE);
    expect(await token.balanceOf(alice.address)).to.equal(50n * ONE);
  });

  it("rejects transfers larger than the balance", async function () {
    const { token, alice, bob } = await deploy();
    await expect(token.connect(alice).transfer(bob.address, 1n))
      .to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
  });

  it("lets the owner mint", async function () {
    const { token, alice } = await deploy();
    await token.mint(alice.address, 10n * ONE);
    expect(await token.balanceOf(alice.address)).to.equal(10n * ONE);
    expect(await token.totalSupply()).to.equal(INITIAL + 10n * ONE);
  });

  it("stops anyone else from minting", async function () {
    const { token, alice } = await deploy();
    await expect(token.connect(alice).mint(alice.address, 1n))
      .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount")
      .withArgs(alice.address);
  });

  it("never mints past MAX_SUPPLY", async function () {
    const { token, alice } = await deploy();
    const available = MAX - INITIAL;
    await token.mint(alice.address, available);
    expect(await token.totalSupply()).to.equal(MAX);
    await expect(token.mint(alice.address, 1n))
      .to.be.revertedWithCustomError(token, "MaxSupplyExceeded")
      .withArgs(1n, 0n);
  });

  it("rejects an initial supply above MAX_SUPPLY", async function () {
    const [owner] = await ethers.getSigners();
    const factory = await ethers.getContractFactory("KumaToken");
    await expect(factory.deploy(owner.address, MAX + 1n))
      .to.be.revertedWithCustomError(factory, "MaxSupplyExceeded");
  });

  it("lets holders burn their own tokens", async function () {
    const { token, owner } = await deploy();
    await token.burn(1_000n * ONE);
    expect(await token.balanceOf(owner.address)).to.equal(INITIAL - 1_000n * ONE);
    expect(await token.totalSupply()).to.equal(INITIAL - 1_000n * ONE);
  });
});
