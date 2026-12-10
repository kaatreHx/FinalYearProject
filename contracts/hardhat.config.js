require("@nomicfoundation/hardhat-toolbox");

/**
 * Land Chain - Hardhat configuration
 * We only need the local Hardhat network for development/testing.
 */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      // RPC_URL lets the Docker Compose deploy container reach the `chain`
      // service (http://chain:8545). Local development keeps the default.
      url: process.env.RPC_URL || "http://127.0.0.1:8545",
      chainId: 31337,
    },
  },
};
