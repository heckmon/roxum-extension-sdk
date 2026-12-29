# Roxum Extension SDK

The Roxum Extension SDK provides APIs for developing extensions for [Roxum](https://github.com/heckmon/roxum-ide), inspired by the VS Code Extension API.

Create, develop, and publish your own extensions to the [Roxum Extensions](https://github.com/heckmon/roxum-extensions) registry.

- [Developing documentation](https://heckmon.github.io/roxum-ide/extension/developing)
- [Publishing documentation](https://heckmon.github.io/roxum-ide/extension/publishing)

## Runtime

Roxum extensions run on [txiki.js](https://github.com/saghul/txiki.js), a lightweight JavaScript runtime powered by QuickJS.

The runtime provides JavaScript APIs and built-in modules supported by txiki.js. Roxum also exposes its own extension APIs for interacting with the editor and the IDE.