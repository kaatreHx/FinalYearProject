# Hardhat image used for two things:
#   1. the local blockchain node (`chain` service)
#   2. the one-shot contract deployment (`deploy` service)
#
# Debian slim is used instead of Alpine because Hardhat ships a native Rust
# binary (@nomicfoundation/edr) that is built against glibc.
FROM node:20-bookworm-slim

WORKDIR /app

# Install dependencies first so this layer is cached when only sources change.
COPY package*.json ./
RUN npm ci

# Copy the contracts, tests and scripts, then compile once at build time so the
# runtime containers do not need to download the Solidity compiler.
COPY . .
RUN npx hardhat compile

EXPOSE 8545

# Overridden by the `deploy` service in docker-compose.yml.
CMD ["npx", "hardhat", "node", "--hostname", "0.0.0.0"]
