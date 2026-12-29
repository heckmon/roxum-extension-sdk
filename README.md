# Roxum Extension SDK

The Roxum Extension SDK provides APIs for developing extensions for [Roxum](https://github.com/heckmon/roxum-ide), inspired by the VS Code Extension API.

Create, develop, and publish your own extensions to the [Roxum Extensions](https://github.com/heckmon/roxum-extensions) registry.

- [Developing documentation](https://heckmon.github.io/roxum-ide/extension/developing)
- [Publishing documentation](https://heckmon.github.io/roxum-ide/extension/publishing)

### Installation

```sh
npm i -D @roxum/extension-sdk
```

### Runtime

Roxum extensions run on [txiki.js](https://github.com/saghul/txiki.js), a lightweight JavaScript runtime powered by QuickJS. So node APIs like `node:fs` aren't available, should be used the corresponding txiki.js APIs.
