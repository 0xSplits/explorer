# Splits Client

## Dev Setup

Make sure to have node installed, can find the current version in package.json. Can find the installation
[here](https://nodejs.org/en/download/). A node version manager can also
be useful, you can read more about it [here](https://github.com/nvm-sh/nvm).

Install pnpm: `npm install --global pnpm`  
Confirm the installation: `pnpm --version`

Run `pnpm install` to add packages.

Setup your `.env.local` file. Copy over the `.env.local.sample` file and fill in the values. You can get the values by:

1. Messaging someone else.
2. After [configuring AWS](../server/README.md#aws):
   1. Run this command: `pnpm exec ts-node fetch-env-secrets.ts`
   2. Paste the entire result into the `.env` file.

## Run
```
pnpm dev:start
```
