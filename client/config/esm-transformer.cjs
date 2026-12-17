/* global require, module */
const { createTransformer } = require("ts-jest").default;

const tsJest = createTransformer();

module.exports = {
  getCacheKey(...args) {
    return tsJest.getCacheKey(...args);
  },
  process(sourceText, sourcePath, options) {
    const patched = sourceText.includes("import.meta.url")
      ? sourceText.replaceAll(
          "import.meta.url",
          'require("node:url").pathToFileURL(__filename).href'
        )
      : sourceText;
    return tsJest.process(patched, sourcePath, options);
  },
};
