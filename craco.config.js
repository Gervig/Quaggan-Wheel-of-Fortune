'use strict';

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      const sourceMapRule = webpackConfig.module.rules.find(
        (rule) => rule?.loader?.includes("source-map-loader"),
      );

      if (sourceMapRule) {
        sourceMapRule.exclude = /@mediapipe[\\/]tasks-vision[\\/]/;
      }

      return webpackConfig;
    },
  },
  devServer: (devServerConfig) => {
    const beforeSetup = devServerConfig.onBeforeSetupMiddleware;
    const afterSetup = devServerConfig.onAfterSetupMiddleware;

    devServerConfig.setupMiddlewares = (middlewares, devServer) => {
      if (typeof beforeSetup === 'function') {
        beforeSetup(devServer);
      }

      if (typeof afterSetup === 'function') {
        afterSetup(devServer);
      }

      return middlewares;
    };

    delete devServerConfig.onBeforeSetupMiddleware;
    delete devServerConfig.onAfterSetupMiddleware;

    return devServerConfig;
  },
};