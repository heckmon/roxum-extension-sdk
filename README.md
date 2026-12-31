# Roxum Extension SDK

The Roxum Extension SDK provides APIs for developing extensions for [Roxum](https://github.com/heckmon/roxum-ide), inspired by the VS Code Extension API.

Create, develop, and publish your own extensions to the [Roxum Extensions](https://github.com/heckmon/roxum-extensions) registry.

- [Developing documentation](https://heckmon.github.io/roxum-ide/docs/Extension/developing-extensions/working)
- [Publishing documentation](https://heckmon.github.io/roxum-ide/docs/Extension/publishing)

### Usage

```sh
npx @roxum/extension-sdk init <project-name>
```

This will generate a template structure.
```sh
cd <project-name>
npm install
```
After writing the extension in `src/extension.ts`, run:
```sh
npm run build
```

This will create the `dist/extension.js`.
**Don't** add the `dist` directory to `.gitignore`

### Publishing
Publish the extension to the [roxum-extensions](https://github.com/heckmon/roxum-extensions) as per the [docs](https://heckmon.github.io/roxum-ide/extension/publishing).

### Runtime

Roxum extensions run on [txiki.js](https://github.com/saghul/txiki.js), a lightweight JavaScript runtime powered by QuickJS. So node APIs like `node:fs` aren't available, should be used the corresponding txiki.js APIs.
