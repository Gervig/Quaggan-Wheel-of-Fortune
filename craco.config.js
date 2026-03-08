'use strict';

module.exports = {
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