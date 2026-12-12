(function installGasRunner(global) {
  'use strict';

  const EXEC_URL_STORAGE_KEY = 'babelb_gas_exec_url';
  const API_TOKEN_STORAGE_KEY = 'babelb_api_token';

  function readQueryUrl() {
    try {
      const url = new URL(global.location.href);
      return url.searchParams.get('gasExecUrl') || url.searchParams.get('gas_exec_url') || '';
    } catch (err) {
      return '';
    }
  }

  function readQueryToken() {
    try {
      const url = new URL(global.location.href);
      return url.searchParams.get('token') || '';
    } catch (err) {
      return '';
    }
  }

  function getExecUrl() {
    const fromQuery = readQueryUrl();
    if (fromQuery) {
      try {
        global.localStorage.setItem(EXEC_URL_STORAGE_KEY, fromQuery);
      } catch (err) {}
      return fromQuery;
    }

    if (global.BABELB_GAS_EXEC_URL) {
      return String(global.BABELB_GAS_EXEC_URL);
    }

    try {
      return global.localStorage.getItem(EXEC_URL_STORAGE_KEY) || '';
    } catch (err) {
      return '';
    }
  }

  function getApiToken() {
    const fromQuery = readQueryToken();
    if (fromQuery) {
      try {
        global.localStorage.setItem(API_TOKEN_STORAGE_KEY, fromQuery);
      } catch (err) {}
      return fromQuery;
    }

    try {
      return global.localStorage.getItem(API_TOKEN_STORAGE_KEY) || '';
    } catch (err) {
      return '';
    }
  }

  async function callAppsScript(action, args) {
    const execUrl = getExecUrl();
    const apiToken = getApiToken();
    if (!execUrl) {
      throw new Error(
        'Mangler GAS /exec-URL. Sett window.BABELB_GAS_EXEC_URL i config.js, ' +
        'eller åpne siden med ?gasExecUrl=https://script.google.com/macros/s/.../exec'
      );
    }
    if (!apiToken) {
      throw new Error('Mangler API-token. Åpne siden med ?token=DIN_HEMMELIGE_NØKKEL.');
    }

    const response = await fetch(execUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        apiToken: apiToken,
        action: action,
        args: Array.prototype.slice.call(args || [])
      })
    });

    const text = await response.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch (err) {
      throw new Error('Ugyldig respons fra GAS: ' + text.slice(0, 500));
    }

    if (!response.ok || !payload || payload.ok === false) {
      throw new Error((payload && payload.error) || ('HTTP ' + response.status));
    }

    return payload.result;
  }

  function makeRunner(successHandler, failureHandler) {
    const target = {
      withSuccessHandler: function withSuccessHandler(handler) {
        return makeRunner(handler, failureHandler);
      },
      withFailureHandler: function withFailureHandler(handler) {
        return makeRunner(successHandler, handler);
      }
    };

    return new Proxy(target, {
      get: function get(obj, prop) {
        if (prop in obj) return obj[prop];
        if (typeof prop !== 'string') return obj[prop];

        return function invokeServerFunction() {
          return callAppsScript(prop, arguments)
            .then(function handleSuccess(result) {
              if (typeof successHandler === 'function') {
                successHandler(result);
              }
              return result;
            })
            .catch(function handleFailure(err) {
              if (typeof failureHandler === 'function') {
                failureHandler(err);
                return null;
              }
              throw err;
            });
        };
      }
    });
  }

  global.BabelBGas = {
    call: callAppsScript,
    getExecUrl: getExecUrl,
    getApiToken: getApiToken
  };

  const initialExecUrl = getExecUrl();
  const initialApiToken = getApiToken();
  if (global.console && typeof global.console.info === 'function') {
    global.console.info('[BabelBGas] GAS_EXEC_URL lagret:', initialExecUrl ? 'ja' : 'nei');
    global.console.info('[BabelBGas] API_TOKEN lagret:', initialApiToken ? 'ja' : 'nei');
  }

  global.google = global.google || {};
  global.google.script = global.google.script || {};
  global.google.script.run = makeRunner(null, null);
})(window);
