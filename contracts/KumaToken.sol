// SPDX-License-Identifier: Unlicense
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title KumaToken
/// @notice A simple ERC-20 token. The whole initial supply goes to the
///         deployer, the owner can mint more up to MAX_SUPPLY, and any
///         holder can burn their own tokens.
contract KumaToken is ERC20, ERC20Burnable, Ownable {
    /// @notice Hard cap on the total supply: 1,000,000 tokens.
    uint256 public constant MAX_SUPPLY = 1_000_000 * 10 ** 18;

    error MaxSupplyExceeded(uint256 requested, uint256 available);

    constructor(address initialOwner, uint256 initialSupply)
        ERC20("Kuma Token", "KUMA")
        Ownable(initialOwner)
    {
        if (initialSupply > MAX_SUPPLY) {
            revert MaxSupplyExceeded(initialSupply, MAX_SUPPLY);
        }
        _mint(initialOwner, initialSupply);
    }

    /// @notice Mint new tokens. Only the owner can call this.
    function mint(address to, uint256 amount) external onlyOwner {
        uint256 available = MAX_SUPPLY - totalSupply();
        if (amount > available) {
            revert MaxSupplyExceeded(amount, available);
        }
        _mint(to, amount);
    }
}
