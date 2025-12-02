// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract FundManager {
    struct Fund {
        address depositor;
        uint256 amount;
        address token;
    }
    struct UserInfo {
        address user;
        address[] tokens;
    }
    mapping(address => mapping(address => uint256)) public balanceOf;
    mapping(address => address[]) public userTokens;
    mapping(address => mapping(address => bool)) public hasToken;
    mapping(address => UserInfo) public userInfo;
    Fund[] public fundHistory;
    address public creator;

    constructor() {
        creator = msg.sender;
    }

    function isCreator(address addr) external view returns (bool) {
        return addr == creator;
    }

    /**
     * @dev Allows users to deposit funds into the contract.
     */
    function depositFunds(Fund memory args) external payable {
        require(args.amount > 0, "Amount must be > 0");

        // Transfer token into the contract
        IERC20(args.token).transferFrom(msg.sender, address(this), args.amount);

        // Update user-token balance
        balanceOf[msg.sender][args.token] += args.amount;

        // Track token for user (only once)
        if (!hasToken[msg.sender][args.token]) {
            userTokens[msg.sender].push(args.token);
            hasToken[msg.sender][args.token] = true;
            userInfo[msg.sender].tokens.push(args.token);
        }

        // Log deposit record
        fundHistory.push(
            Fund({
                depositor: msg.sender,
                amount: args.amount,
                token: args.token
            })
        );
    }

    function giveAllowance(
        address token,
        address spender,
        uint256 amount
    ) external {
        IERC20(token).approve(spender, amount);
    }

    function withdrawFunds(address token, uint256 amount) external {
        require(balanceOf[msg.sender][token] >= amount, "Insufficient balance");

        // Update user-token balance
        balanceOf[msg.sender][token] -= amount;

        // Transfer token back to the user
        IERC20(token).transfer(msg.sender, amount);
    }

    function fundUserTrade(
        address user,
        address token,
        uint256 amount
    ) external {
        require(this.isCreator(msg.sender), "Only creator can fund trades");
        require(balanceOf[user][token] >= amount, "Insufficient balance");

        // Update user-token balance
        balanceOf[user][token] -= amount;

        IERC20(token).transfer(msg.sender, amount);
    }
    function getUserBalance(address user, address token) external view returns (uint256) {
        return balanceOf[user][token];
    }
}
